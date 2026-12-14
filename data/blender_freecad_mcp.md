# MCP, beyond the browser.

<header class="cover">
<div>
<small>Nokia C7-00 &nbsp; / &nbsp; Work in progress</small>
<h1>MCP, <span>beyond the browser.</span></h1>
<p>I built local connectors for Blender and FreeCAD. I think CAD is AI’s way into the physical world.</p>
<nav aria-label="Jump to section"><a href="#connectors">Connectors</a><a href="#sheets">Drawings</a><a href="#model">3D assembly ↓</a></nav>
</div>
<img src="../data/c7/Graphite.png" width="1500" height="1125" alt="Front and back of the graphite Nokia C7 in Blender">
</header>

I’ve been fussing over the little lock slider on the side of a Nokia C7. In my model it moves all of two millimeters.

[Last time](accelerating_ui_ux_with_playwright_and_chrome_mcp.html), I wrote about using Playwright and Chrome DevTools over MCP. If a button looked fine but didn’t work, I could have the agent click it and see what happened.

I wanted to do that with a physical button.

I’m rebuilding the phone with Astra 6.3. I can already ask it to move the slider in FreeCAD and check whether it catches on the housing. What I can’t tell you yet is how it feels under my thumb.

<h2 id="connectors">Getting into the apps</h2>

The first thing I missed was the browser screenshot. Both my connectors have a tool called `look`. It grabs the viewport I’m looking at. I can point out a highlight on the silver rim in Blender, then ask Astra to check the edge radius in FreeCAD.

<figure class="pipeline">
<a href="../data/c7/local-mcp.svg"><picture><source media="(max-width:680px)" srcset="../data/c7/local-mcp-mobile.svg"><img src="../data/c7/local-mcp.svg" alt="Astra 6.3 uses separate local MCP bridges to inspect the Blender scene and the FreeCAD document."></picture></a>
<figcaption><span>Two local servers · 14 tools</span> <a href="../data/c7/local-mcp.svg">Source SVG ↗</a></figcaption>
</figure>

**Blender** took a little care. My add-on listens on localhost, but the socket thread never touches `bpy`. It queues the request. A Blender timer picks it up on the main thread and sends the result back through the queue.

**FreeCAD** already has a Qt event loop. My macro starts a `QTcpServer` there, with access to the open document. Run the macro again and the listener stops.

I start the add-on from Blender’s **Local MCP** panel and run `FreeCAD_Local.FCMacro`. On the other end, my MCP client launches two Python bridges over stdio. I’m in WSL, but I run the bridges with Windows Python so they can read the session keys the desktop apps write.

<details class="setup"><summary>Client config and a sample tool call</summary>

For example, here’s how I’d register the two local servers in a Codex config. The executable uses a WSL path and the scripts use Windows paths. These are example locations.

```toml
[mcp_servers.blender]
command = "/mnt/c/Python/python.exe"
args = ["C:/CAD/blender_bridge.py"]

[mcp_servers.freecad]
command = "/mnt/c/Python/python.exe"
args = ["C:/CAD/freecad_bridge.py"]
```

Both bridges share `local_cad_mcp.py`. Say I ask Astra to check the housing I exported. Here’s what the MCP call looks like with an example path.

```json
{
  "jsonrpc": "2.0",
  "id": 1,
  "method": "tools/call",
  "params": {
    "name": "inspect_step",
    "arguments": {
      "path": "C:/CAD/C7-Housing.step"
    }
  }
}
```

The bridge checks the arguments, adds the session key and sends a single JSON request to the macro. FreeCAD reads the STEP with `Part.read` and returns validity, dimensions, volume and topology. The open document stays put.

I check the live connections with `get_addon_status` and `get_freecad_status`. Listing the tools alone only tells me the bridges started. Both connectors also expose Python execution with my user privileges, so I keep them for trusted sessions.

</details>

One thing I had to fix in the FreeCAD connector was the way it measured a part. The default bounding box can pick up a little extra space around a fillet. It’s easy to read that as extra material.

I changed one line to use `shape.optimalBoundingBox(False)`. Now the connector measures the underlying geometry directly.

<section class="studio">
<img loading="lazy" src="../data/c7/Exploded.png" width="1500" height="1125" alt="Exploded Blender study of the glass, keymat, display, chassis, board, battery and rear housing">
<div>
<small>Blender &nbsp; / &nbsp; Rev B</small>
<h2>All of this in 10.5 mm.</h2>
<p>The exploded view makes it look easy. Close the phone and the board, battery and display all want the same space.</p>
<a href="../data/c7/C7-Blueprint.svg">Exterior blueprint ↗</a>
</div>
</section>

## Four revisions of the same phone

The Blender render looks pretty convincing. Then you try to slide the lock.

<section id="sheets" aria-label="C7 drawing revisions">
<div class="drawing-stack">
<a href="../data/c7/C7-004.svg"><img src="../data/c7/C7-004.svg" loading="lazy" alt="Longitudinal and transverse sections through the phone"></a>
<a href="../data/c7/C7-101.svg"><img src="../data/c7/C7-101.svg" loading="lazy" alt="Bare C7 housing and rear recesses"></a>
<a href="../data/c7/enclosure.svg"><img src="../data/c7/enclosure.svg" loading="lazy" alt="Hollow enclosure with side openings and a section through the wall"></a>
<a href="../data/c7/C7-102.svg"><img src="../data/c7/C7-102.svg" loading="lazy" alt="Eleven parts in the FreeCAD assembly with estimated fits"></a>
</div>
<div class="chapters">
<section><small>Revision B</small><h3>The stack</h3><p>The battery, display and board have to share those 10.5 mm. This cut through the middle is where I started.</p><a href="../data/c7/C7-004.svg">Open drawing ↗</a></section>
<section><small>Revision C</small><h3>The housing</h3><p>I took the internals out and gave the back cover a place to sit. That recess is 0.65 mm deep in my model.</p><a href="../data/c7/C7-101.svg">Open drawing ↗</a></section>
<section><small>Revision D</small><h3>The openings</h3><p>The lock slider needs room to move. Look along the right edge, just below the volume keys.</p><a href="../data/c7/enclosure.svg">Open drawing ↗</a></section>
<section><small>Revision E</small><h3>The assembly</h3><p>With the slider and shell as separate solids, I can finally ask how close they get as the slider moves.</p><a href="../data/c7/C7-102.svg">Open drawing ↗</a></section>
</div>
</section>

<details class="archive"><summary>Browse all six Rev B drawings</summary>
<figure class="book">
<nav class="sheets" aria-label="Revision B sheets">
<a href="../data/c7/C7-001.svg" data-note="Six views locate the controls, ports and camera.">01 Exterior</a>
<a href="../data/c7/C7-002.svg" data-note="Compare the display opening with the outline of the rear cover.">02 Display</a>
<a href="../data/c7/C7-003.svg" data-note="The camera band, grille and keys at larger scales.">03 Optics</a>
<a href="../data/c7/C7-004.svg" aria-current="true" data-note="Two cuts through the estimated internal stack.">04 Sections</a>
<a href="../data/c7/C7-005.svg" data-note="Eight assemblies separated into individual studies.">05 Atlas</a>
<a href="../data/c7/C7-006.svg" data-note="The parts list pairs each assembly with its intended finish.">06 Parts</a>
</nav>
<a id="plate" href="../data/c7/C7-004.svg" target="_blank" rel="noopener"><img loading="lazy" src="../data/c7/C7-004.svg" alt="Longitudinal and transverse section studies"></a>
<figcaption><span id="note" aria-live="polite">Two cuts through the estimated internal stack.</span><a href="../data/c7/C7-004.svg" target="_blank" rel="noopener" id="expand">Source SVG ↗</a></figcaption>
</figure>
</details>

## Does the slider clear the shell?

<figure class="exchange">
<figcaption>Reconstructed exchange · Rev E</figcaption>
<p><b>Me</b>Move the lock slider a millimeter each way. Check the gap along the way too.</p>
<p><b>Astra 6.3</b>I checked five positions. The smallest gap was 0.15 mm at all five.</p>
</figure>

I love that I can be that casual about the question and still get a [table of measurements](../data/c7/Travel.csv) back.

<figure class="travel">
<svg viewBox="0 0 600 185" role="img" aria-label="Enlarged schematic of the lock slider and its five sampled positions">
<rect x="45" y="32" width="510" height="80" rx="40" fill="#07111f" stroke="#799cb9" stroke-width="2"/>
<path d="M65 72H535" stroke="#7297b6" stroke-dasharray="4 8"/>
<g id="keycap">
<rect x="213" y="42" width="174" height="60" rx="30" fill="url(#metal)"/>
<path d="M276 62v20m12-20v20m12-20v20m12-20v20m12-20v20" stroke="#566c80" stroke-width="4" stroke-linecap="round"/>
</g>
<defs><linearGradient id="metal" x2="0" y2="1"><stop stop-color="#fff"/><stop offset=".5" stop-color="#acc5d7"/><stop offset="1" stop-color="#718aa3"/></linearGradient></defs>
<path d="M150 126v10m75-10v10m75-10v10m75-10v10m75-10v10" stroke="#99e1fa" stroke-width="2"/>
<g fill="#c7deed" font-family="monospace" font-size="19" text-anchor="middle"><text x="150" y="162">−1</text><text x="225" y="162">−0.5</text><text x="300" y="162">0</text><text x="375" y="162">+0.5</text><text x="450" y="162">+1</text></g>
</svg>
<label>Drag the lock <input id="lock" type="range" min="-1" max="1" step=".5" value="0"><output for="lock">0.0 mm</output></label>
<figcaption><span>Rev E · Schematic</span><span>Min. gap &nbsp; 0.15 mm</span></figcaption>
</figure>

Those five checks tell me about the geometry I drew. I still need to measure a real C7 to know how close I got.

<figure id="model">
<div id="housing">
<a href="../data/c7/C7-102.pdf"><img src="../data/c7/C7-102.svg" alt="FreeCAD assembly drawing"></a>
<canvas width="1200" height="1200" aria-label="Rotatable 11-part C7 enclosure assembly"></canvas>
<div class="controls">
<small>FreeCAD &nbsp; / &nbsp; Rev E</small>
<h3>Nokia C7-00</h3>
<p>Drag the phone to turn it. Slide the parts apart to see where the door meets the shell.</p>
<label>Rotate <input aria-label="Assembly rotation in degrees" type="range" min="0" max="360" value="236"></label>
<label>Separate parts <input id="spread" type="range" min="0" max="100" value="55"></label>
</div>
</div>
<figcaption>11 parts · STEP export <span>Separation for illustration</span></figcaption>
</figure>

This is why I keep coming back to CAD. I can take the same geometry Astra just checked, use it to make a prototype. Then I get to find out which of my assumptions were wrong.

Take the battery door. The [fit report](../data/c7/Fits.csv) puts it 0.05 mm from the enclosure at the closest point. Will it sit flush?

There’s only one test I want to run for that. Snap the cover on and slide my thumb across the seam.

<details><summary>Sources and project files</summary>
<p>Work in progress. The drawings reference the Nokia C7 data sheet, C7-00 user guide and RM-675 service manual. Internal geometry and clearances are estimates.</p>
<a href="../data/c7/C7-Drawing-Set.pdf">Rev B drawing set</a> · <a href="../data/c7/C7-101.pdf">Rev C PDF</a> · <a href="../data/c7/C7-101.dxf" download>Rev C DXF</a> · <a href="../data/c7/C7-102.pdf">Rev E assembly</a>
</details>
