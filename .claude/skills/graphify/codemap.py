#!/usr/bin/env python3
"""Code map of this site, so code can be found without reading whole files.

  codemap.py outline <game folder or file>   functions and their line numbers
  codemap.py def <name> [game folder]        where it is defined
  codemap.py callers <name> [game folder] | callees <name> [game folder]
  codemap.py chain <from> <to>

Graphify doesn't read scripts inside HTML, so each page's inline scripts are
copied to <page folder>.page.js, keeping the page's line numbers. Everything is
built in ~/.cache, never in the repo. No model is used, so it costs no tokens.
"""
import hashlib, os, re, shutil, subprocess, sys
from pathlib import Path

PKG = "graphifyy==0.9.137"
REPO = Path(__file__).resolve().parents[3]
HOME = Path.home() / ".cache" / "codemap"
TREE = HOME / hashlib.sha1(str(REPO).encode()).hexdigest()[:10]
VENV_BIN = HOME / "venv" / ("Scripts" if os.name == "nt" else "bin")
BIN = VENV_BIN / ("graphify.exe" if os.name == "nt" else "graphify")
BACK = "e63334287a3deaa3/"
SCRIPT = re.compile(r"<script\b([^>]*)>(.*?)</script>", re.S | re.I)
CODE = re.compile(r"\bfunction\b|=>|\bclass\s|\bdef\s")
NOT_JS = re.compile(r"""\bsrc=|\btype=["']?(?!module|text/javascript)""", re.I)


def install():
    if BIN.exists():
        return
    print("codemap: installing " + PKG + " (first run only)", file=sys.stderr)
    subprocess.run([sys.executable, "-m", "venv", str(HOME / "venv")], check=True)
    subprocess.run([str(VENV_BIN / "pip"), "install", "-q", PKG], check=True)


def page_name(rel):
    folder = os.path.dirname(rel)
    if folder.startswith(BACK):
        folder = folder[len(BACK):]
    elif folder and (REPO / BACK / rel).is_file():
        folder = "site/" + folder  # a redirect with the same name as a game
    stem = os.path.basename(rel)[:-5]
    name = folder.replace("/", "_") or "root"
    return name + ("" if stem == "index" else "_" + stem) + ".page.js"


def inline_js(html):
    lines = [""] * (html.count("\n") + 1)
    for m in SCRIPT.finditer(html):
        if NOT_JS.search(m.group(1)):
            continue
        start = html.count("\n", 0, m.start(2))
        for i, line in enumerate(m.group(2).split("\n")):
            lines[start + i] += line
    return "\n".join(lines)


def sources():
    listed = subprocess.run(
        ["git", "ls-files", "-co", "--exclude-standard", "-z"],
        cwd=REPO, capture_output=True, text=True, check=True).stdout.split("\0")
    for rel in listed:
        path = REPO / rel
        if rel.startswith((".", "_tests/")) or not path.is_file():
            continue
        if rel.endswith(".html"):
            yield page_name(rel), path, True
        elif rel.endswith((".js", ".mjs", ".py")):
            # minified libraries and very large word lists are data, not code anyone searches
            if ".min." in rel or ".wasm." in rel or path.stat().st_size > 600_000:
                continue
            yield rel, path, False


def build():
    TREE.mkdir(parents=True, exist_ok=True)
    wanted, changed = set(), False
    for name, path, is_page in sources():
        text = path.read_text(encoding="utf-8", errors="replace")
        if is_page:
            text = inline_js(text)
        if not CODE.search(text) or "do not edit" in text[:300].lower():
            continue  # empty, or a data file built by a script
        wanted.add(name)
        out = TREE / name
        if not out.exists() or out.read_text(encoding="utf-8", errors="replace") != text:
            out.parent.mkdir(parents=True, exist_ok=True)
            out.write_text(text, encoding="utf-8")
            changed = True
    for old in TREE.rglob("*"):
        rel = old.relative_to(TREE).as_posix()
        if old.is_file() and not rel.startswith("graphify-out/") and rel not in wanted:
            old.unlink()
            changed = True
    if changed or not (TREE / "graphify-out" / "graph.json").exists():
        print("codemap: updating the map", file=sys.stderr)
        # --force re-reads every file (2 minutes), so only use it when the plain
        # update (a few seconds) is refused, as it can be when code was removed.
        for extra in ([], ["--force"]):
            done = subprocess.run([str(BIN), "update", ".", "--no-cluster"] + extra,
                                  cwd=TREE, capture_output=True, text=True)
            if done.returncode == 0:
                break
        if done.returncode:
            shutil.rmtree(TREE / "graphify-out", ignore_errors=True)
            sys.exit("codemap: build failed\n" + done.stderr[-2000:])


def show(out, only):
    """Print lookup results, limited to one game and short enough to be worth reading."""
    lines = out.splitlines()
    if only:
        lines = [l for l in lines if l.lstrip().startswith(only)] or [
            "codemap: nothing for that name in " + only.rstrip(".:/")]
    for line in lines[:40]:
        print(line[:200])
    if len(lines) > 40:
        print(f"codemap: {len(lines) - 40} more lines not shown; add a game folder to narrow it")


def main():
    args = sys.argv[1:]
    if len(args) < 2 or args[0] not in ("outline", "def", "callers", "callees", "chain"):
        sys.exit(__doc__)
    HOME.mkdir(parents=True, exist_ok=True)
    with open(HOME / "lock", "w") as lock:
        try:  # one build at a time, when several agents ask at once
            import fcntl
            fcntl.flock(lock, fcntl.LOCK_EX)
        except ImportError:
            pass  # Windows
        install()
        build()
    if args[0] == "outline" and not (TREE / args[1]).is_file():
        target = args[1].strip("/")
        if target.endswith(".html"):
            in_back = not (REPO / target).is_file() or target.startswith(BACK)
            args[1] = page_name(BACK + target.removeprefix(BACK) if in_back else target)
        else:
            args[1] = target.removeprefix(BACK).replace("/", "_") + ".page.js"
        if not (TREE / args[1]).is_file():
            sys.exit("codemap: no code found for " + sys.argv[2])
    only = None
    if args[0] in ("def", "callers", "callees") and len(args) > 2:
        game = args.pop().strip("/").removeprefix(BACK).removesuffix("/index.html")
        flat = game.replace("/", "_") + ".page.js"
        only = flat + ":" if (TREE / flat).is_file() else game + ("" if "." in game else "/")
        if args[0] != "def" and only.endswith(":"):
            args[1] = only + args[1]  # graphify's FILE:NAME, for names used in many games
    done = subprocess.run([str(BIN)] + args, cwd=TREE, capture_output=True, text=True)
    if args[0] == "outline":
        print(done.stdout, end="")
    else:
        # "ambiguous" lists arrive on stderr and can be just as long
        show(done.stdout or done.stderr, only)
    sys.exit(done.returncode)


if __name__ == "__main__":
    main()
