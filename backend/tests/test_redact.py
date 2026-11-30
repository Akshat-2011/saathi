from app.redact import redact_text

# Cases copied from web/test/redact.test.js (redactText tests) so both stacks stay in parity.


def test_phones():
    assert redact_text("call 9876543210 now") == "call [फ़ोन] now"
    assert redact_text("+91 98765 43210") == "[फ़ोन]"
    assert redact_text("+91-9876543210") == "[फ़ोन]"


def test_devanagari_digits_and_zero_prefix():
    assert redact_text("९८७६५४३२१०") == "[फ़ोन]"
    assert redact_text("09876543210") == "[फ़ोन]"
    assert redact_text("०९८७६५४३२१०") == "[फ़ोन]"
    assert redact_text("कोड ४८२१ है") == "कोड [कोड] है"
    assert redact_text("x 98765 43210 y") == "x [फ़ोन] y"


def test_codes():
    assert redact_text("OTP 4821 is") == "OTP [कोड] is"
    assert redact_text("code 123456") == "code [कोड]"
    assert redact_text("room 12 floor 3") == "room 12 floor 3"


def test_email():
    assert redact_text("mail a.b@example.com ok") == "mail [ईमेल] ok"


def test_clean_and_nonstring():
    assert redact_text("राहुल को फ़ोन करो") == "राहुल को फ़ोन करो"
    assert redact_text(None) == ""
