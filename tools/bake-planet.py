"""Optional offline atlas build. Requires Playwright and a WebGL2 browser."""
from pathlib import Path
from playwright.sync_api import sync_playwright
from base64 import b64decode
import os

root = Path(__file__).resolve().parents[1]
source = (root / 'src' / 'planet-material.js').read_text('utf8').split(chr(96))[1]
with sync_playwright() as pw:
    browser = pw.chromium.launch(executable_path=os.getenv('CHROME_PATH'), headless=True,
        args=['--disable-background-networking', '--enable-unsafe-swiftshader'])
    page = browser.new_page()
    result = page.evaluate("""async source => {
      const c = document.createElement('canvas');
      c.width = 2048; c.height = 1024;
      const gl = c.getContext('webgl2', { alpha: false, antialias: false });
      const program = gl.createProgram();
      for (const [kind, code] of [[gl.VERTEX_SHADER, `#version 300 es
        out vec2 uv;
        void main() {
          vec2 st = vec2((gl_VertexID << 1) & 2, gl_VertexID & 2);
          uv = vec2(st.x, 1.-st.y);
          gl_Position = vec4(2.*st-1.,0.,1.);
        }`], [gl.FRAGMENT_SHADER, source]]) {
        const shader = gl.createShader(kind);
        gl.shaderSource(shader,code); gl.compileShader(shader);
        if (!gl.getShaderParameter(shader,gl.COMPILE_STATUS)) throw Error(gl.getShaderInfoLog(shader));
        gl.attachShader(program,shader);
      }
      gl.linkProgram(program);
      if (!gl.getProgramParameter(program,gl.LINK_STATUS)) throw Error(gl.getProgramInfoLog(program));
      gl.useProgram(program);
      gl.drawArrays(gl.TRIANGLES,0,3);
      const blob = await new Promise(resolve=>c.toBlob(resolve,'image/webp',.94));
      if (blob.type !== 'image/webp') throw Error('WebP encoder unavailable');
      const bytes = new Uint8Array(await blob.arrayBuffer());
      let s = '';
      for(let i=0;i<bytes.length;i+=16384) s+=String.fromCharCode(...bytes.subarray(i,i+16384));
      return btoa(s);
    }""", source)
    browser.close()
atlas = root / 'assets' / 'img' / 'watch_planet.webp'
atlas.write_bytes(b64decode(result))
print(atlas, atlas.stat().st_size)
