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
    // 0 in a wide column, 1 in a narrow one. A phone rail is too narrow to read
    // a round bundle of 26 hairlines, so there it becomes a flat ribbon of 14
    // thicker filaments that banks as it falls.
    uniform float compact;
    // A filament is a line of light: its profile falls off as a gaussian, so a
    // strand thinner than a pixel still reads as a clean hairline.
    float line(float d,float w){return exp(-d*d/(w*w));}
    void main(){
      vec2 uv=gl_FragCoord.xy/size;
      float y=1.-uv.y;                 // 0 at the top of the strand
      float x=uv.x-.5;
      float t=time*.2;
      float lanes=mix(26.,14.,compact);
      // The spine sways: two long waves, plus a third at an unrelated frequency
      // in the narrow layout so the path never repeats down the page.
      float spine=mix(.145,.125,compact)*sin(y*mix(3.1,2.7,compact)+t*.45)
                 +mix(.05,.05,compact)*sin(y*mix(6.9,4.3,compact)-t*.29)
                 +compact*.032*sin(y*7.9+t*.23);
      // The ribbon's banking angle: face-on it fills the rail, edge-on every
      // filament collapses onto one bright seam.
      float roll=y*14.+t*.75+progress*4.;
      float ink=0.,hot=0.;
      for(int i=0;i<26;i++){
        float n=float(i);
        float live=step(n,lanes-.5);   // unused lanes contribute nothing
        float phase=n*2.3999632;       // golden angle: no two filaments pair up
        float u=(n/(lanes-1.))*2.-1.;  // -1..1 across the ribbon
        // Scroll pays the strand out from the top; each filament reaches its
        // tip slightly before or after its neighbours.
        float tip=progress+.014*sin(phase+progress*4.);
        float formed=smoothstep(0.,.17,tip-y);
        float reveal=1.-smoothstep(tip-.03,tip+.008,y);
        // Wide: a helix, so every filament has a front and a back pass.
        float angle=y*17.+phase+t*.85+progress*9.+(1.-formed)*3.;
        float offBundle=mix(.105,.062,formed)*(.82+.18*sin(phase*1.7))*sin(angle)
                       +.0012*sin(y*31.-t*.7+phase);
        float depthBundle=.5+.5*cos(angle);
        // Narrow: a ribbon, each filament held at its own place across it.
        float offRibbon=u*mix(.24,.205,formed)*cos(roll)+.004*sin(y*19.+phase);
        float depthRibbon=.5+.5*u*sin(roll);
        float d=abs(x-spine-mix(offBundle,offRibbon,compact));
        float depth=mix(depthBundle,depthRibbon,compact);
        // The pulse: a bright band travelling down each filament.
        float wave=.5+.5*sin(y*7.5-time*1.15+phase*.6);
        float pulse=pow(wave,5.);
        // Widths are set in device pixels, so filaments stay equally crisp
        // whatever the canvas is scaled to.
        float width=mix(mix(.42,.73,depth),mix(1.7,2.8,depth),compact)/size.x;
        float halo=mix(2.3,5.2,compact)/size.x;
        float bloom=mix(9.,16.,compact)/size.x;
        float strand=(line(d,width)*.8+line(d,halo)*.1+line(d,bloom)*.02)*reveal*live;
        float front=mix(.3,1.,depth);  // filaments at the back read fainter
        ink+=strand*front*(.5+.5*pulse);
        hot+=strand*front*pulse;
      }
      float ends=smoothstep(0.,.03,y)*(1.-smoothstep(.97,1.,y));
      float energy=clamp(hot*mix(1.5,1.9,compact),0.,1.);
      vec3 slate=vec3(.3,.33,.39);     // resting filament
      vec3 cobalt=vec3(.157,.275,.722);// --main, where the light is passing
      vec3 color=mix(slate,cobalt,smoothstep(0.,.75,energy));
      float alpha=(1.-exp(-ink*mix(2.9,3.4,compact)))*(.62+.38*energy)*ends;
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
    progress: gl.getUniformLocation(program, 'progress'),
    compact: gl.getUniformLocation(program, 'compact')
  };

  let lost = false, compact = 0;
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
      // Below a phone rail's width the ribbon reads better than the bundle;
      // in between the two models cross-fade rather than switching.
      compact = 1 - Math.min(1, Math.max(0, (rect.width - 130) / 90));
      gl.viewport(0, 0, canvas.width, canvas.height);
    },
    draw(time, progress) {
      if (lost) return;
      gl.clearColor(0, 0, 0, 0);
      gl.clear(gl.COLOR_BUFFER_BIT);
      gl.uniform2f(uniforms.size, canvas.width, canvas.height);
      gl.uniform1f(uniforms.time, time * .001);
      gl.uniform1f(uniforms.progress, progress);
      gl.uniform1f(uniforms.compact, compact);
      gl.drawArrays(gl.TRIANGLES, 0, 6);
    }
  };
};
