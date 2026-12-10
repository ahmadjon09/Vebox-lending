from vbox.runtime import server_port


def test_port_uses_gradio_setting_instead_of_platform_port():
    assert server_port({"PORT": "7861"}) == 7860
    assert server_port({"PORT": "7861", "GRADIO_SERVER_PORT": "7862"}) == 7862
