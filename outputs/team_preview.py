from http.server import BaseHTTPRequestHandler,ThreadingHTTPServer
from pathlib import Path
from urllib.parse import urlsplit,unquote
import mimetypes
root=Path(__file__).resolve().parents[1]/"feature-importance-bias-lab"/"сайт"
names="""about.html app.js cleveland.csv code-course.css common.js course.html curriculum.js dancer.js dancing-heart.svg data.js heart-icon.svg home.js index.html lab.css laboratory.js learning.css learning.js navigation.css python-worker.js repeated_results.csv research.html results.csv results.html scenario_results.csv solutions.js style.css three-LICENSE.txt three.min.js""".split()
files={'/'+name:(root/name).read_bytes() for name in names}
for path in (root/'pyodide-0.27.7').iterdir():
    if path.suffix in ('.js','.json','.whl','.zip','.wasm') and path.is_file() and not path.is_symlink():
        files['/pyodide-0.27.7/'+path.name]=path.read_bytes()
class Preview(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def do_GET(self):
        path=unquote(urlsplit(self.path).path)
        if path=='/': path='/index.html'
        if path not in files: return self.send_error(404)
        self.send_response(200)
        mime={'.js':'text/javascript','.wasm':'application/wasm','.css':'text/css','.svg':'image/svg+xml'}.get(Path(path).suffix) or mimetypes.guess_type(path)[0] or 'application/octet-stream'
        self.send_header('Content-Type',mime)
        self.send_header('X-Robots-Tag','noindex, nofollow')
        self.send_header('Content-Length',str(len(files[path])))
        self.end_headers()
        if self.command=='GET': self.wfile.write(files[path])
    do_HEAD=do_GET
ThreadingHTTPServer(('127.0.0.1',8532),Preview).serve_forever()
