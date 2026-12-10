import pathlib


def test_supervisor_script_compiles():
    path = pathlib.Path(__file__).resolve().parents[1] / "scripts" / "supervise.py"
    compile(path.read_text(), str(path), "exec")
