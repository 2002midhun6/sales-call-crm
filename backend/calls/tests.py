from rest_framework.test import APITestCase

from .models import Caller


class IncomingCallFlowTests(APITestCase):
    def test_new_caller_then_returning_caller(self):
        # First call: unknown number -> new caller popup
        r = self.client.post("/api/calls/incoming", {"phone": "+91 98765 43210"}, format="json")
        self.assertEqual(r.status_code, 201)
        first = r.json()
        self.assertTrue(first["is_first_call"])
        self.assertEqual(first["previous_calls"], [])

        # Agent fills in details and the conversation
        caller_id = first["caller"]["id"]
        self.client.patch(f"/api/callers/{caller_id}", {
            "name": "Anu", "location": "Kochi", "source": "webinar",
            "source_detail": "Data Science webinar, Dec",
        }, format="json")
        self.client.patch(f"/api/calls/{first['id']}", {
            "conversation": "Asked about fees", "outcome": "follow_up", "handled": True,
        }, format="json")
        self.assertEqual(self.client.get("/api/calls/pending").json(), [])

        # Same number calls again, written differently -> recognised
        r = self.client.post("/api/calls/incoming", {"From": "09876543210"})
        second = r.json()
        self.assertFalse(second["is_first_call"])
        self.assertEqual(second["caller"]["name"], "Anu")
        self.assertEqual(second["caller"]["source"], "webinar")
        self.assertEqual(second["previous_calls"][0]["conversation"], "Asked about fees")
        self.assertEqual(Caller.objects.count(), 1)

        pending = self.client.get("/api/calls/pending").json()
        self.assertEqual([c["id"] for c in pending], [second["id"]])

    def test_query_string_webhook_and_bad_number(self):
        self.assertEqual(self.client.get("/api/calls/incoming?CallFrom=9876500000").status_code, 201)
        self.assertEqual(self.client.post("/api/calls/incoming", {}).status_code, 400)

    def test_webhook_token(self):
        with self.settings(CALL_WEBHOOK_TOKEN="secret"):
            self.assertEqual(self.client.post("/api/calls/incoming", {"phone": "9876500000"}).status_code, 403)
            r = self.client.post("/api/calls/incoming?token=secret", {"phone": "9876500000"})
            self.assertEqual(r.status_code, 201)

    def test_search_callers(self):
        self.client.post("/api/calls/incoming", {"phone": "9876543210"})
        Caller.objects.update(name="Rahul")
        self.assertEqual(len(self.client.get("/api/callers?search=rah").json()), 1)
        self.assertEqual(len(self.client.get("/api/callers?search=43210").json()), 1)
        self.assertEqual(len(self.client.get("/api/callers?search=zzz").json()), 0)
