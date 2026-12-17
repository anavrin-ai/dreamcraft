#!/usr/bin/env python3
"""DreamCraft in its own window (GTK 4 + WebKitGTK).

Starts the DreamCraft server (server.mjs) for the chosen website folder on two free ports, shows the
editor in a window and stops the server when the window closes. The chosen folder is remembered in
~/.config/dreamcraft/window.json. A site folder may hold a dreamcraft.json with the same options as
the command line (site, source, public, build, publish, search, elements), paths relative to it.

A site that brings its own DreamCraft server says so instead, and the window shows that editor:
  { "server": "node admin/server.mjs", "url": "http://127.0.0.1:4777/design/" }
The command runs in the site folder (on the computer, outside the Flatpak) only when the url does not answer
yet, and it is left running when the window closes (it should stop by itself).

Run from a clone:  python3 desktop/dreamcraft-window.py   (needs PyGObject, GTK 4, libadwaita, WebKitGTK 6)
"""
import json, os, shutil, signal, socket, subprocess, sys, urllib.parse
import gi
gi.require_version('Gtk', '4.0'); gi.require_version('Adw', '1'); gi.require_version('WebKit', '6.0')
from gi.repository import Adw, Gio, GLib, Gtk, WebKit
try:
    gi.require_version('GLibUnix', '2.0'); from gi.repository import GLibUnix
except (ImportError, ValueError):
    GLibUnix = None

APP_ID = 'io.github.anavrin_ai.DreamCraft'
HERE = os.path.dirname(os.path.abspath(__file__))
APP_DIR = next((d for d in (os.environ.get('DREAMCRAFT_APP', ''), os.path.dirname(HERE), '/app/share/dreamcraft')
                if d and os.path.isfile(os.path.join(d, 'server.mjs'))), '')
NODE = os.environ.get('DREAMCRAFT_NODE') or shutil.which('node') or next((p for p in ('/app/node/bin/node',) if os.path.isfile(p)), 'node')
CONF = os.path.join(GLib.get_user_config_dir(), 'dreamcraft', 'window.json')
DATA = os.path.join(GLib.get_user_data_dir(), 'dreamcraft')
FLATPAK = bool(os.environ.get('FLATPAK_ID'))
PT = (os.environ.get('LANGUAGE') or os.environ.get('LC_ALL') or os.environ.get('LC_MESSAGES') or os.environ.get('LANG') or '').lower().startswith('pt')
T = lambda en, pt: pt if PT else en
OPTS = ('site', 'source', 'public', 'data', 'art-dir', 'search', 'elements', 'build', 'publish')
PATH_OPTS = ('site', 'source', 'public', 'data', 'art-dir', 'elements')


def load_conf():
    try:
        with open(CONF) as f: return json.load(f)
    except Exception: return {}


def save_conf(c):
    os.makedirs(os.path.dirname(CONF), exist_ok=True)
    with open(CONF, 'w') as f: json.dump(c, f, indent=2)


def free_ports():
    """Two free consecutive ports: the editor and its preview (editor + 1)."""
    def free(p):
        s = socket.socket()
        try: s.bind(('127.0.0.1', p)); return True
        except OSError: return False
        finally: s.close()
    for p in range(4790, 4990, 2):
        if free(p) and free(p + 1): return p
    raise RuntimeError(T('No free port found.', 'Nenhuma porta livre.'))


def child_setup():
    """The server gets its own process group and stops if the window process dies."""
    os.setsid()
    try:
        import ctypes
        ctypes.CDLL(None, use_errno=True).prctl(1, signal.SIGTERM)  # PR_SET_PDEATHSIG
    except Exception: pass


def seed(src, dst):
    """Copies a folder shipped with the app to a writable place, once."""
    if not os.path.isdir(dst) and os.path.isdir(src): shutil.copytree(src, dst)
    return dst


class Window(Adw.ApplicationWindow):
    def __init__(self, app):
        super().__init__(application=app, title='DreamCraft', default_width=1440, default_height=900)
        self.proc = None; self.folder = None; self.wait_id = 0; self.log = []
        self.title = Adw.WindowTitle(title='DreamCraft')
        bar = Adw.HeaderBar(title_widget=self.title)
        open_btn = Gtk.Button(icon_name='folder-open-symbolic', tooltip_text=T('Open another site…', 'Abrir outro site…'))
        open_btn.connect('clicked', lambda *_: self.choose())
        bar.pack_start(open_btn)
        self.stack = Gtk.Stack()
        self.web = WebKit.WebView(vexpand=True, hexpand=True)
        self.web.connect('decide-policy', self.on_policy)
        self.web.connect('create', self.on_create)
        st = self.web.get_settings()
        st.set_enable_developer_extras(True)
        st.set_javascript_can_access_clipboard(True)
        self.stack.add_named(self.web, 'web')
        self.page = Adw.StatusPage(icon_name=APP_ID, vexpand=True)
        btns = Gtk.Box(orientation=Gtk.Orientation.VERTICAL, spacing=12, halign=Gtk.Align.CENTER)
        b1 = Gtk.Button(label=T('Choose the website folder…', 'Escolher a pasta do site…'), css_classes=['suggested-action', 'pill'])
        b1.connect('clicked', lambda *_: self.choose())
        b2 = Gtk.Button(label=T('Try the example site', 'Experimentar o site de exemplo'), css_classes=['pill'])
        b2.connect('clicked', lambda *_: self.open_example())
        btns.append(b1); btns.append(b2)
        self.page.set_child(btns)
        self.stack.add_named(self.page, 'page')
        box = Gtk.Box(orientation=Gtk.Orientation.VERTICAL)
        box.append(bar); box.append(self.stack)
        self.set_content(box)
        self.connect('close-request', lambda *_: self.stop() or False)
        last = load_conf().get('folder')
        if last and os.path.isdir(last): self.start(last)
        else: self.welcome()

    # ---- screens ----
    def welcome(self, error=''):
        self.title.set_subtitle('')
        self.page.set_title(T('Welcome to DreamCraft', 'Boas-vindas ao DreamCraft') if not error else T('DreamCraft could not open this site', 'O DreamCraft não conseguiu abrir este site'))
        self.page.set_description(error or T('Pick the folder of your website (plain HTML, or the output folder of your build).',
                                             'Escolha a pasta do seu site (HTML simples, ou a pasta gerada pelo build).'))
        self.stack.set_visible_child_name('page')

    def choose(self):
        d = Gtk.FileDialog(title=T('Website folder', 'Pasta do site'))
        if self.folder: d.set_initial_folder(Gio.File.new_for_path(self.folder))
        def done(dlg, res):
            try: f = dlg.select_folder_finish(res)
            except GLib.Error: return
            if f and f.get_path(): self.start(f.get_path())
        d.select_folder(self, None, done)

    def open_example(self):
        ex = seed(os.path.join(APP_DIR, 'example'), os.path.join(DATA, 'example'))
        self.start(ex)

    # ---- the server ----
    @staticmethod
    def read_cfg(folder):
        try:
            with open(os.path.join(folder, 'dreamcraft.json')) as f: return json.load(f)
        except FileNotFoundError: return {}
        except Exception as e: raise RuntimeError('dreamcraft.json: ' + str(e))

    def args_for(self, folder, cfg):
        a = {'site': folder}
        for k in OPTS:
            v = cfg.get(k)
            if v is None: continue
            if k == 'search' and isinstance(v, list): v = ':'.join(os.path.join(folder, x) for x in v)
            elif k in PATH_OPTS: v = os.path.join(folder, v)
            a[k] = str(v)
        if 'elements' not in a and FLATPAK:  # the app's own folder is read-only: elements get a copy you can add to
            a['elements'] = seed(os.path.join(APP_DIR, 'elements'), os.path.join(DATA, 'elements'))
        if folder == os.path.join(DATA, 'example'): a.setdefault('search', folder)
        return a

    def start(self, folder):
        self.stop()
        try:
            cfg = self.read_cfg(folder)
            if cfg.get('server') or cfg.get('url'): return self.start_own(folder, cfg)
            a = self.args_for(folder, cfg)
            port = free_ports()
        except Exception as e:
            self.welcome(str(e)); return
        cmd = [NODE, os.path.join(APP_DIR, 'server.mjs'), '--port', str(port), '--no-open', '--lang', 'pt-BR' if PT else 'en']
        for k, v in a.items(): cmd += ['--' + k, v]
        env = dict(os.environ, DREAMCRAFT_NO_OPEN='1')
        self.log = []
        try:
            self.proc = subprocess.Popen(cmd, cwd=folder, env=env, stdout=subprocess.PIPE, stderr=subprocess.STDOUT, text=True, preexec_fn=child_setup)
        except Exception as e:
            self.welcome(str(e)); return
        add_fd = getattr(GLibUnix, 'fd_add_full', None) if GLibUnix else None
        (add_fd or GLib.unix_fd_add_full)(GLib.PRIORITY_DEFAULT, self.proc.stdout.fileno(), GLib.IOCondition.IN | GLib.IOCondition.HUP, self.on_output, self.proc)
        self.remember(folder)
        url = 'http://127.0.0.1:%d/' % port
        tries = [0]
        def wait():
            if not self.proc: return False
            if self.proc.poll() is not None:
                self.wait_id = 0; self.welcome('\n'.join(self.log[-8:]) or T('The server stopped.', 'O servidor parou.')); return False
            s = socket.socket()
            try:
                s.settimeout(0.2); s.connect(('127.0.0.1', port))
            except OSError:
                tries[0] += 1
                if tries[0] > 300:
                    self.wait_id = 0; self.welcome(T('The server did not start.', 'O servidor não iniciou.')); return False
                return True
            finally: s.close()
            self.wait_id = 0
            self.web.load_uri(url); self.stack.set_visible_child_name('web'); return False
        self.wait_id = GLib.timeout_add(100, wait)

    def remember(self, folder):
        self.folder = folder
        c = load_conf(); c['folder'] = folder; save_conf(c)
        self.title.set_subtitle(os.path.basename(folder.rstrip('/')) or folder)

    @staticmethod
    def answers(url):
        """True when something listens at the url's host and port."""
        u = urllib.parse.urlsplit(url)
        s = socket.socket()
        try:
            s.settimeout(0.3); s.connect((u.hostname or '127.0.0.1', u.port or 80)); return True
        except OSError: return False
        finally: s.close()

    def start_own(self, folder, cfg):
        """The site's own DreamCraft server: started on the computer if it is not running yet."""
        url = cfg.get('url') or 'http://127.0.0.1:4777/'
        if not self.local(url): raise RuntimeError('dreamcraft.json: url must be on 127.0.0.1 or localhost.')
        self.remember(folder)
        if not self.answers(url):
            cmd = cfg.get('server')
            if not cmd: raise RuntimeError(T('The editor of this site is not running.', 'O editor deste site não está rodando.'))
            # started in the background on the computer: the shell returns at once, so nothing of the app
            # (not even the Flatpak sandbox) waits for the server, which stops by itself
            bg = '(' + cmd + ') </dev/null >/dev/null 2>&1 &'
            run = ['flatpak-spawn', '--host', '--directory=' + folder, 'bash', '-lc', bg] if FLATPAK else ['bash', '-lc', bg]
            subprocess.run(run, cwd=folder, stdin=subprocess.DEVNULL, stdout=subprocess.DEVNULL, stderr=subprocess.DEVNULL, timeout=20, start_new_session=True)
        tries = [0]
        def wait():
            if self.answers(url):
                self.wait_id = 0; self.web.load_uri(url); self.stack.set_visible_child_name('web'); return False
            tries[0] += 1
            if tries[0] > 300:
                self.wait_id = 0; self.welcome(T('The editor of this site did not start.', 'O editor deste site não iniciou.')); return False
            return True
        self.wait_id = GLib.timeout_add(100, wait)

    def on_output(self, fd, cond, proc):
        line = proc.stdout.readline() if proc.stdout and not proc.stdout.closed else ''
        if not line: return False
        sys.stdout.write(line); sys.stdout.flush(); self.log.append(line.rstrip())
        del self.log[:-50]
        return True

    def stop(self):
        if self.wait_id: GLib.source_remove(self.wait_id); self.wait_id = 0
        p, self.proc = self.proc, None
        if p and p.poll() is None:
            try: os.killpg(p.pid, signal.SIGTERM); p.wait(timeout=3)
            except Exception:
                try: os.killpg(p.pid, signal.SIGKILL)
                except Exception: pass

    # ---- links: the editor stays inside the window, the rest of the web opens in the browser ----
    @staticmethod
    def local(uri): return uri.startswith(('http://127.0.0.1:', 'http://localhost:', 'about:', 'blob:', 'data:'))

    def on_policy(self, web, decision, kind):
        if kind == WebKit.PolicyDecisionType.NAVIGATION_ACTION:
            uri = decision.get_navigation_action().get_request().get_uri()
            if not self.local(uri):
                Gtk.UriLauncher.new(uri).launch(self, None, None); decision.ignore(); return True
        elif kind == WebKit.PolicyDecisionType.RESPONSE and not decision.is_mime_type_supported():
            decision.download(); return True
        return False

    def on_create(self, web, action):
        uri = action.get_request().get_uri()
        if uri and uri != 'about:blank': Gtk.UriLauncher.new(uri).launch(self, None, None)
        return None


class App(Adw.Application):
    def __init__(self):
        super().__init__(application_id=APP_ID, flags=Gio.ApplicationFlags.DEFAULT_FLAGS)
        self.win = None
        q = Gio.SimpleAction.new('quit', None); q.connect('activate', lambda *_: self.win and self.win.close()); self.add_action(q)
        self.set_accels_for_action('app.quit', ['<Control>q'])
        # F5 / Ctrl+R reload the editor (after DreamCraft or the site's editor was updated)
        r = Gio.SimpleAction.new('reload', None); r.connect('activate', lambda *_: self.win and self.win.web.reload_bypass_cache()); self.add_action(r)
        self.set_accels_for_action('app.reload', ['F5', '<Control>r'])

    def do_activate(self):
        if not self.win: self.win = Window(self)
        self.win.present()


if __name__ == '__main__':
    if not APP_DIR: sys.exit('DreamCraft: server.mjs not found (set DREAMCRAFT_APP).')
    GLib.set_prgname(APP_ID); GLib.set_application_name('DreamCraft')
    sys.exit(App().run(sys.argv[:1]))
