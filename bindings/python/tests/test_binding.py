from pathlib import Path

import pytest
from tree_sitter import Language, Parser, Query

import tree_sitter_razor_modern

ROOT = Path(__file__).resolve().parents[3]
LANGUAGE = Language(tree_sitter_razor_modern.language())


def test_parses_a_fixture():
    source = ROOT.joinpath("examples", "Counter.razor").read_bytes()
    tree = Parser(LANGUAGE).parse(source)
    assert tree.root_node.type == "compilation_unit"
    assert not tree.root_node.has_error


@pytest.mark.parametrize("name", [n for n in tree_sitter_razor_modern.__all__ if n.endswith("_QUERY")])
def test_every_exported_query_compiles(name):
    Query(LANGUAGE, getattr(tree_sitter_razor_modern, name))


def test_every_query_file_is_exported():
    exported = {n for n in tree_sitter_razor_modern.__all__ if n.endswith("_QUERY")}
    shipped = {f"{p.stem.upper()}_QUERY" for p in (ROOT / "queries").glob("*.scm")}
    assert exported == shipped
