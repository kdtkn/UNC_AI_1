"""Prepare the optional local Python runtime for the course website."""
from concurrent.futures import ThreadPoolExecutor
from hashlib import sha256
import json
from pathlib import Path
from urllib.request import urlopen

version = "0.27.7"
root = Path(__file__).resolve().parent / "сайт" / ("pyodide-" + version)
url = f"https://cdn.jsdelivr.net/pyodide/v{version}/full/"


def download(name, digest=None):
    if Path(name).name != name:
        raise ValueError(name)
    target = root / name
    if target.exists() and (not digest or sha256(target.read_bytes()).hexdigest() == digest):
        return
    with urlopen(url + name, timeout=100) as response:
        data = response.read()
    if digest and sha256(data).hexdigest() != digest:
        raise ValueError("Invalid checksum: " + name)
    target.write_bytes(data)
    print(name, len(data), flush=True)


if __name__ == "__main__":
    root.mkdir(exist_ok=True)
    with ThreadPoolExecutor(6) as pool:
        jobs = [pool.submit(download, f) for f in
                ["pyodide.asm.wasm", "python_stdlib.zip", "pyodide.asm.js", "pyodide.js"]]
        download("pyodide-lock.json")
        packages = json.loads((root / "pyodide-lock.json").read_text("utf8"))["packages"]
        pending = ["pandas", "scikit-learn", "matplotlib"]
        seen = set()
        while pending:
            key = pending.pop()
            if key in seen:
                continue
            seen.add(key)
            pkg = packages[key]
            pending.extend(pkg["depends"])
            jobs.append(pool.submit(download, pkg["file_name"], pkg["sha256"]))
        for job in jobs:
            job.result()
    (root / "ready.json").write_text(json.dumps(sorted(seen)))
