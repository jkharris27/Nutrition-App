import unittest
from unittest.mock import patch
from preview_service import application

class PreviewTests(unittest.TestCase):
    def request(self, method="POST", token="x"*40, origin="https://jkharris27.github.io"):
        statuses=[]
        result=application({"REQUEST_METHOD":method,"PATH_INFO":"/preview","HTTP_ORIGIN":origin,
                            "HTTP_AUTHORIZATION":"Bearer "+token}, lambda status, headers: statuses.append(status))
        return statuses[0], b"".join(result)
    @patch.dict("os.environ", {"RENPHO_PREVIEW_TOKEN":"x"*40,"RENPHO_PREVIEW_ENABLED":"yes"})
    @patch("preview_service.preview", return_value={"metrics":["weightLb"],"days":1})
    def test_auth_and_preview(self, fetch):
        self.assertEqual(self.request(token="wrong")[0], "401 Unauthorized")
        self.assertEqual(self.request(origin="https://other.example")[0], "404 Not Found")
        fetch.assert_not_called()
        status, body=self.request()
        self.assertEqual(status,"200 OK")
        self.assertEqual(body,b'{"metrics":["weightLb"],"days":1}')
        fetch.assert_called_once()
    @patch.dict("os.environ", {"RENPHO_PREVIEW_TOKEN":"x"*40,"RENPHO_PREVIEW_ENABLED":"no"})
    @patch("preview_service.preview")
    def test_disabled(self, fetch):
        self.assertEqual(self.request()[0], "503 Service Unavailable")
        fetch.assert_not_called()

if __name__ == "__main__":
    unittest.main()
