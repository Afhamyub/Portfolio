/* Journey strand: a compact bundle of hairline filaments that wave down the
   page and twist around a common spine, with a pulse of light running through
   them. Drawn on the GPU in one fragment shader — every filament is evaluated
   per pixel, which is what keeps them sub-pixel thin without aliasing.

   On this light page the filaments are drawn as colour over the paper rather
   than as glow: at rest they are a soft slate, and where the pulse passes they
   gather into the page's cobalt and turn solid. Scroll grows the bundle from
   the top, so the strand is still tied to the timeline below it.

   The portfolio's render loop owns scheduling: it calls resize() on layout
   changes and draw(time, progress) per frame while the section is visible, or
   draw(0, 1) once under reduced motion. */
window.createJourneyEnergy = function (canvas) {
  const gl = canvas.getContext('webgl', {alpha:true, antialias:false, depth:false, premultipliedAlpha:false, powerPreference:'low-power'});
  if (!gl) { canvas.classList.add('energy-fallback'); return {draw(){}, resize(){}}; }

  const vertex = 'attribute vec2 p;void main(){gl_Position=vec4(p,0.,1.);}';
  const fragment = `precision mediump float;
    uniform vec2 size;uniform float time;uniform float progress;
    // A filament is a line of light: its profile falls off as a gaussian, so a
    // strand thinner than a pixel still reads as a clean hairline.
    float line(float d,float w){return exp(-d*d/(w*w));}
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      float y=1.-uv.y;                 // 0 at the top of the strand
      float x=uv.x-.5;
      float t=time*.2;
      // The whole bundle sways: one long wave with a shorter one over it.
      float spine=.145*sin(y*3.1+t*.46)+.05*sin(y*6.9-t*.27);
      float ink=0.,hot=0.;
      for(int i=0;i<26;i++){
        float n=float(i);
        float phase=n*2.3999632;       // golden angle: no two filaments pair up
        // Scroll pays the bundle out from the top; each filament reaches its
        // tip slightly before or after its neighbours.
        float tip=progress+.014*sin(phase+progress*4.);
        float formed=smoothstep(0.,.17,tip-y);
        float reveal=1.-smoothstep(tip-.03,tip+.008,y);
        // Projecting a helix gives every filament a front and a back pass
        // rather than a flat wiggle; loose at the tip, tight once formed.
        float angle=y*17.+phase+t*.85+progress*9.+(1.-formed)*3.;
        float depth=.5+.5*cos(angle);
        float radius=mix(.105,.062,formed)*(.82+.18*sin(phase*1.7));
        float braid=radius*sin(angle)+.0012*sin(y*31.-t*.7+phase);
        float d=abs(x-spine-braid);
        // The pulse: a bright band travelling down each filament.
        float wave=.5+.5*sin(y*7.5-time*1.15+phase*.6);
        float pulse=pow(wave,5.);
        float width=mix(.0011,.0019,depth);
        float strand=(line(d,width)*.8+line(d,.006)*.1+line(d,.024)*.02)*reveal;
        float front=mix(.3,1.,depth);  // filaments at the back read fainter
        ink+=strand*front*(.5+.5*pulse);
        hot+=strand*front*pulse;
      }
      float ends=smoothstep(0.,.03,y)*(1.-smoothstep(.97,1.,y));
      float energy=clamp(hot*1.5,0.,1.);
      vec3 slate=vec3(.3,.33,.39);     // resting filament
      vec3 cobalt=vec3(.157,.275,.722);// --main, where the light is passing
      vec3 color=mix(slate,cobalt,smoothstep(0.,.75,energy));
      float alpha=(1.-exp(-ink*2.9))*(.62+.38*energy)*ends;
      gl_FragColor=vec4(color,alpha);
    }`;

  function compile(type, source) {
    const shader = gl.createShader(type);
    gl.shaderSource(shader, source);
    gl.compileShader(shader);
    if (!gl.getShaderParameter(shader, gl.COMPILE_STATUS)) { gl.deleteShader(shader); return null; }
    return shader;
  }
  const vs = compile(gl.VERTEX_SHADER, vertex), fs = compile(gl.FRAGMENT_SHADER, fragment);
  if (!vs || !fs) { canvas.classList.add('energy-fallback'); return {draw(){}, resize(){}}; }
  const program = gl.createProgram();
  gl.attachShader(program, vs); gl.attachShader(program, fs); gl.linkProgram(program);
  if (!gl.getProgramParameter(program, gl.LINK_STATUS)) { canvas.classList.add('energy-fallback'); return {draw(){}, resize(){}}; }
  gl.useProgram(program);

  const buffer = gl.createBuffer();
  gl.bindBuffer(gl.ARRAY_BUFFER, buffer);
  gl.bufferData(gl.ARRAY_BUFFER, new Float32Array([-1,-1, 1,-1, -1,1, -1,1, 1,-1, 1,1]), gl.STATIC_DRAW);
  const position = gl.getAttribLocation(program, 'p');
  gl.enableVertexAttribArray(position);
  gl.vertexAttribPointer(position, 2, gl.FLOAT, false, 0, 0);
  // Filaments are drawn as ink over the paper, so blend on their own alpha.
  gl.enable(gl.BLEND);
  gl.blendFuncSeparate(gl.SRC_ALPHA, gl.ONE_MINUS_SRC_ALPHA, gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
  const uniforms = {
    size: gl.getUniformLocation(program, 'size'),
    time: gl.getUniformLocation(program, 'time'),
    progress: gl.getUniformLocation(program, 'progress')
  };

  let lost = false;
  canvas.addEventListener('webglcontextlost', event => {
    event.preventDefault(); lost = true; canvas.classList.add('energy-fallback');
  });

  return {
    resize() {
      const rect = canvas.getBoundingClientRect();
      const dpr = Math.min(2, window.devicePixelRatio || 1);
      canvas.width = Math.max(1, Math.round(rect.width * dpr));
      // The timeline can be very tall; cap the buffer and let it stretch.
      canvas.height = Math.max(1, Math.min(2048, Math.round(rect.height * dpr)));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(time, progress) {
      if (lost) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.size, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, time * .001);
      gl.uniform1f(uniforms.progress, progress);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  };
};
