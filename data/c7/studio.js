const sheets = document.querySelectorAll('.sheets a')
const plate = document.querySelector('#plate')
for (const sheet of sheets) {
    sheet.onclick = event => {
        if (event.ctrlKey || event.metaKey || event.shiftKey) return
        event.preventDefault()
        sheets.forEach(link => link.removeAttribute('aria-current'))
        sheet.setAttribute('aria-current', 'true')
        plate.href = plate.firstElementChild.src = sheet.href
        document.querySelector("#expand").href = sheet.href
        plate.firstElementChild.alt = sheet.textContent
        document.querySelector('#note').textContent = sheet.dataset.note
    }
}

const reduced = matchMedia('(prefers-reduced-motion: reduce)')
const stage = document.querySelector('#housing')
const canvas = stage.querySelector('canvas')
const slider = stage.querySelector('input')
const spread = stage.querySelector('#spread')
function initViewer(gl) {
    const program = gl.createProgram()
    function shader(type, source) {
        const part = gl.createShader(type)
        gl.shaderSource(part, source)
        gl.compileShader(part)
        gl.attachShader(program, part)
    }
    shader(gl.VERTEX_SHADER, `
        attribute vec3 position, normal;
        uniform vec2 angle;
        uniform vec3 shift;
        uniform float scale;
        varying vec3 N;
        void main(){
            vec2 s=sin(angle), c=cos(angle);
            mat3 rot=mat3(1.,0.,0., 0.,c.y,s.y, 0.,-s.y,c.y)
                    *mat3(c.x,0.,-s.x, 0.,1.,0., s.x,0.,c.x);
            vec3 p=rot*(position+shift-vec3(0.,0.,5.25));
            gl_Position=vec4(p.xy/scale,-p.z/120.,1.-p.z/460.);
            N=rot*normal;
        }`)
    shader(gl.FRAGMENT_SHADER, `
        precision highp float;
        uniform vec3 finish;
        varying vec3 N;
        void main(){
            vec3 n=normalize(N);
            float light=.45+.33*dot(n,normalize(vec3(-.6,.8,.65)));
            float shine=pow(max(0.,dot(n,normalize(vec3(-.45,.4,1.)))),24.);
            vec3 color=finish*light+shine*.48;
            color+=vec3(.22,.46,.56)*pow(1.-abs(n.z),3.);
            gl_FragColor=vec4(color,1.);
        }`)
    gl.linkProgram(program)
    if (!gl.getProgramParameter(program, gl.LINK_STATUS)) return
    gl.useProgram(program)
    const [vertices, normals, indices, parts] = window.c7Assembly
    for (const [name, values] of [['position',vertices],['normal',normals]]) {
        const loc = gl.getAttribLocation(program, name)
        gl.bindBuffer(gl.ARRAY_BUFFER, gl.createBuffer())
        gl.bufferData(gl.ARRAY_BUFFER, new Float32Array(values), gl.STATIC_DRAW)
        gl.enableVertexAttribArray(loc)
        gl.vertexAttribPointer(loc, 3, gl.FLOAT, false, 0, 0)
    }
    gl.bindBuffer(gl.ELEMENT_ARRAY_BUFFER, gl.createBuffer())
    gl.bufferData(gl.ELEMENT_ARRAY_BUFFER, new Uint16Array(indices), gl.STATIC_DRAW)
    gl.enable(gl.DEPTH_TEST)
    const angle = gl.getUniformLocation(program,'angle')
    let tilt = -.19
    const scale = gl.getUniformLocation(program,'scale')
    const shift = gl.getUniformLocation(program,'shift')
    const finish = gl.getUniformLocation(program,'finish')
    // STEP solid order: enclosure, glass, door, camera insert, lens, five side keys, power.
    const offsets = [[0,0,0],[0,0,44],[0,0,-40],[0,0,-32],[0,0,-53]]
    const colors = [[.83,.93,1],[.10,.19,.31],[.48,.62,.8],[.96,.94,.88],[.1,.38,.74]]
    const draw = () => {
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT)
        gl.uniform2f(angle, slider.value*Math.PI/180, tilt)
        const distance = spread.value / 100
        gl.uniform1f(scale, 69 + 21 * distance)
        parts.forEach(([start, count], index) => {
            const offset = offsets[index] || (index === 10 ? [0,12,0] : [20,0,0])
            gl.uniform3fv(shift, offset.map(v => v * distance))
            gl.uniform3fv(finish, colors[index] || [1,.7,.4])
            gl.drawElements(gl.TRIANGLES, count, gl.UNSIGNED_SHORT, start)
        })
    }
    stage.classList.add('live')
    let manual = false
    slider.oninput = spread.oninput = () => { manual = true; draw() }
    canvas.onpointerdown = e => {
        canvas.setPointerCapture(e.pointerId)
        const {clientX,clientY} = e, start = +slider.value, pitch = tilt
        canvas.onpointermove = move => {
            manual = true
            slider.value = (start + (move.clientX-clientX)*.8 + 3600)%360
            tilt = Math.max(-1.55, Math.min(1.55,pitch+(move.clientY-clientY)*.008))
            draw()
        }
    }
    canvas.onlostpointercapture = () => canvas.onpointermove = null
    draw()
    return () => {
        if (manual || reduced.matches) return
        const box = stage.getBoundingClientRect()
        if (box.top > innerHeight || box.bottom < 0) return
        slider.value = Math.round(205 + 70*(innerHeight-box.top)/(innerHeight+box.height))
        draw()
    }
}
const gl = canvas.getContext('webgl',{alpha:true,antialias:true})
const spin = gl && Array.isArray(window.c7Assembly) && initViewer(gl)
function scrollPage(){
    if (spin) spin()
}
addEventListener('scroll',scrollPage,{passive:true})
scrollPage()

// The illustration shows the five offsets sampled in Travel.csv.
const lock = document.querySelector('#lock')
function moveLock() {
    const offset = lock.valueAsNumber
    document.querySelector('#keycap').setAttribute('transform', 'translate(' + (offset * 150) + ' 0)')
    lock.nextElementSibling.value = offset.toFixed(1) + ' mm'
}
lock.addEventListener('input', moveLock)
moveLock()
const track = document.querySelector('.travel svg')
function slideTo(event) {
    const box = track.getBoundingClientRect()
    lock.value = ((event.clientX - box.left) / box.width - .5) * 4
    moveLock()
}
track.onpointerdown = event => {
    track.setPointerCapture(event.pointerId)
    lock.focus({preventScroll:true})
    slideTo(event)
}
track.onpointermove = event => {
    if (track.hasPointerCapture(event.pointerId)) slideTo(event)
}

// Keep each sheet alongside its revision notes on tall, wide screens.
// Narrow screens and reduced-motion readers get the sheets in reading order.
const sequence = document.querySelector('#sheets')
const revisions = Array.from(sequence.querySelectorAll('.chapters section'))
const drawings = Array.from(sequence.querySelectorAll('.drawing-stack a'))
const wide = matchMedia('(min-width: 901px) and (min-height: 630px) and (prefers-reduced-motion: no-preference)')
let current = -1
function updateDrawing() {
    if (!wide.matches) return
    const box = sequence.getBoundingClientRect()
    if (box.top > innerHeight || box.bottom < 0) return
    const midpoint = (innerHeight + 90) / 2
    let active = 0
    revisions.forEach((revision, i) => {
        if (revision.getBoundingClientRect().top <= midpoint) active = i
    })
    if (current === active) return
    current = active
    revisions.forEach((revision, i) => {
        revision.classList.toggle('current', i === active)
        drawings[i].classList.toggle('current', i === active)
        drawings[i].inert = i !== active
    })
}
function arrangeSheets(){
    current = -1
    sequence.classList.toggle('pinned', wide.matches)
    drawings.forEach((link, i) => {
        link.inert = false
        if (wide.matches) sequence.firstElementChild.append(link)
        else revisions[i].prepend(link)
    })
    updateDrawing()
}
wide.addEventListener('change', arrangeSheets)
addEventListener('scroll', updateDrawing, {passive:true})
addEventListener('resize', updateDrawing)
arrangeSheets()
