import importlib.util
import pathlib
import tomllib
import unittest

ROOT = pathlib.Path(__file__).resolve().parents[1]
spec = importlib.util.spec_from_file_location("prepare", ROOT / "scripts/prepare-shopify-config.py")
module = importlib.util.module_from_spec(spec)
spec.loader.exec_module(module)

class ConfigTests(unittest.TestCase):
    source = (ROOT / "shopify.app.toml").read_text()
    client = "a" * 32
    origin = "https://independent.example.com"

    def test_valid(self):
        result = tomllib.loads(module.prepare(self.source, self.client, self.origin + "/"))
        self.assertEqual(result["client_id"], self.client)
        self.assertEqual(result["application_url"], self.origin)
        self.assertEqual(result["app_proxy"]["url"], self.origin)
        self.assertEqual(result["app_proxy"]["subpath"], "checkouts")
        self.assertIn("write_draft_orders", result["access_scopes"]["scopes"])

    def test_invalid(self):
        for client, origin in [
            ("", self.origin),
            ("d5953d88bbd19de108cdc22d1ca37810", self.origin),
            (self.client, "https://old.n327915941.workers.dev"),
            (self.client, "https://unconfigured.invalid"),
            (self.client, "http://independent.example.com"),
            (self.client, self.origin + "/path"),
            (self.client, self.origin + "?x=1"),
            (self.client, "https://user@independent.example.com"),
        ]:
            with self.subTest(client=client, origin=origin):
                with self.assertRaises(ValueError):
                    module.prepare(self.source, client, origin)

    def test_existing_identity_mismatch(self):
        with self.assertRaises(ValueError):
            module.prepare(self.source.replace("UNCONFIGURED", "b" * 32), self.client, self.origin)

if __name__ == "__main__":
    unittest.main()
