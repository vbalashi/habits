import os
import tempfile
import unittest
import threading
import json
from urllib.request import Request, urlopen
from urllib.error import HTTPError


class FamilyTest(unittest.TestCase):
    def test_revision_and_validation(self):
        with tempfile.TemporaryDirectory() as root:
            os.environ["DATA_DIR"] = root
            import server
            with server.ThreadingHTTPServer(("127.0.0.1",0),server.Handler) as http:
                threading.Thread(target=http.serve_forever,daemon=True).start()
                url=f"http://127.0.0.1:{http.server_port}/api/family"
                profile=dict(id='test',name='Тест',days=7,shape=2,art=1,color=0,rows=['Читать'],start='2028-02-29')
                def put(rev):
                    body=json.dumps(dict(rev=rev,profiles=[profile])).encode()
                    try:
                        with urlopen(Request(url,data=body,method='PUT',headers={'Content-Type':'application/json'})) as r:
                            return r.status
                    except HTTPError as e:
                        e.close()
                        return e.code
                self.assertEqual(put(0),200)
                self.assertEqual(put(0),409)
                self.assertEqual(json.load(urlopen(url))['profiles'],[profile])
                profile['rows']=['Я'*96]*24
                self.assertTrue(server.valid([dict(profile,font='Lora')]))
                self.assertFalse(server.valid([dict(profile,font='Other')]))
                self.assertTrue(server.valid([dict(profile,font='Prata',habitFont='Nunito')]))
                self.assertFalse(server.valid([dict(profile,habitFont='Other')]))
                self.assertFalse(server.valid([dict(profile,rows=['x'*97])]))
                profile['rows']=['']*25
                self.assertEqual(put(1),400)
                profile["rows"]=["Читать"]
                for days in (0,1,7,13,14,30):
                    self.assertTrue(server.valid([dict(profile,days=days)]))
                for days in (31,-1,True,0.5):
                    self.assertFalse(server.valid([dict(profile,days=days)]))
                for art in range(23):
                    self.assertTrue(server.valid([dict(profile,art=art)]))
                self.assertFalse(server.valid([dict(profile,art=23)]))
                for notes in (True,False):
                    self.assertTrue(server.valid([dict(profile,notes=notes,showWeeks=not notes)]))
                self.assertFalse(server.valid([dict(profile,notes=1)]))
                self.assertFalse(server.valid([dict(profile,showWeeks="false")]))
                http.shutdown()
