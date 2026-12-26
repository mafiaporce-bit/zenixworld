# ZENIX · Zenji’s Infinite Worlds

Explore a tropical archipelago by drone, truck, boat or animal. Wade through Palm River, meet the hippos, or fly a rocket from Starfall Cay.

## Run locally

Serve this directory with a static HTTP server. For example, from the repository root, run

```sh
python3 -m http.server 8000 --bind 127.0.0.1
```

Open [the game](http://127.0.0.1:8000/) in a browser. The game uses JavaScript modules, so opening the source index directly from the filesystem can prevent loading. The repository root is also the publish directory for static hosting. No build step is required.

## Play

Use the left stick to move and swipe the scene to steer or change altitude. **Switch** opens the vehicle, destination and animal picker. On a keyboard, use **WASD** to move, **Q/E** to turn, **R/F** to climb or descend, **Shift** to boost and **Space** for the main action. **X** opens Switch, **M** opens the map and **Esc** pauses.

### Deliver a container

1. Start with **Cranes**. At Crane 02, choose **Dock ship** and wait for Atlas to stop.
2. Select **Load ship**, then **To Sunbird**. For manual steering, choose **Undock** instead.
3. At Sunbird Port, choose **Use crane** and **To truck**. Drive the loaded truck along the causeway.
4. Use **Board ship** to carry a truck across the water. Once docked, choose **Drive off**.

### Explore the water

Choose **River** to start in the shallows. Watch the depth indicator as the river meets the ocean. Choose **Dive** to go underwater and **Surface** to come back up.

## Project files

- `index.html`, `game.css` and `main.js` contain the game interface and startup code.
- `shift.js` coordinates movement, interactions and switching between rides.
- `render.js` and `cpu.js` provide the WebGL and Canvas renderers.
- `freight.js`, `dock.js`, `boats.js` and `trucks.js` handle the two ports and cargo transport.
- `geography.js`, `shore.js` and `herds.js` define the terrain, wading and wildlife.

The Three.js and font license notices are included alongside their assets.
