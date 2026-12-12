import os
import unittest

# Keep app import and table creation isolated from any configured database.
os.environ["DATABASE_URL"] = "sqlite:///:memory:"

from main import app


class ProductoOpenAPITests(unittest.TestCase):
    @classmethod
    def setUpClass(cls):
        cls.schema = app.openapi()

    def test_documentation_routes_are_enabled(self):
        paths = {route.path for route in app.routes}
        self.assertEqual(app.docs_url, "/docs")
        self.assertEqual(app.openapi_url, "/openapi.json")
        self.assertIn("/docs", paths)
        self.assertIn("/openapi.json", paths)

    def test_openapi_contains_product_operations_and_response_codes(self):
        paths = self.schema["paths"]
        self.assertIn("get", paths["/api/productos"])
        self.assertIn("post", paths["/api/productos"])
        self.assertEqual(set(paths["/api/productos"]["get"]["responses"]), {"200"})
        self.assertIn("422", paths["/api/productos"]["post"]["responses"])

        by_code = paths["/api/productos/{codigo}"]
        self.assertTrue({"get", "put", "delete"}.issubset(by_code))
        for method in ("get", "put", "delete"):
            self.assertIn("404", by_code[method]["responses"])
            self.assertIn("422", by_code[method]["responses"])
            self.assertIn("schema", by_code[method]["responses"]["404"]["content"]["application/json"])

    def test_models_include_field_constraints_and_examples(self):
        schemas = self.schema["components"]["schemas"]
        request_schema = schemas["ProductoCreate"]
        self.assertEqual(request_schema["required"], ["nombre", "precio", "stock"])
        self.assertEqual(request_schema["additionalProperties"], False)
        self.assertTrue(request_schema["properties"]["precio"]["minimum"] == 0)
        self.assertIn("examples", request_schema)
        self.assertIn("examples", schemas["ProductoResponse"])
        self.assertEqual(schemas["ErrorResponse"]["examples"][0], {"detail": "Producto no encontrado"})


if __name__ == "__main__":
    unittest.main()
