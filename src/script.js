import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'
import { FontLoader } from 'three/examples/jsm/loaders/FontLoader.js'
import { TextGeometry } from 'three/examples/jsm/geometries/TextGeometry.js'
import * as dat from 'lil-gui'

/**
 * Base
 */
// Canvas
const canvas = document.querySelector('canvas.webgl')

// Scene
const scene = new THREE.Scene()
scene.fog = new THREE.Fog(0x000011, 10, 50) // Add fog for depth

/**
 * Debug UI
 */
const gui = new dat.GUI()

// Parameters for tweaking
const parameters = {
    nameColor: 0xffd700, // Gold color for name
    starColor: 0x4a90e2, // Blue color for stars
    backgroundColor: 0x000011, // Dark blue background
    spinStars: () => {
        starGroup.rotation.y += Math.PI * 2
    },
    metalness: 0.8,
    roughness: 0.2,
    starCount: 150,
    starSpeed: 0.8,
    starTwinkle: true,
    nameGlow: true,
    nameRotation: true
}

/**
 * Textures
 */
const textureLoader = new THREE.TextureLoader()

// Load star textures
const starGlowTexture = textureLoader.load('https://raw.githubusercontent.com/mrdoob/three.js/dev/examples/textures/sprites/glow1.png')
const goldMatcapTexture = textureLoader.load('/textures/matcaps/8.png')
const blueMatcapTexture = textureLoader.load('/textures/matcaps/3.png')

// Configure textures
goldMatcapTexture.wrapS = THREE.RepeatWrapping
goldMatcapTexture.wrapT = THREE.RepeatWrapping

/**
 * Create Star Geometry
 */
function createStarGeometry(points = 5, outerRadius = 0.4, innerRadius = 0.15) {
    const geometry = new THREE.BufferGeometry()
    const vertices = []
    
    for(let i = 0; i < points * 2; i++) {
        const angle = (i / (points * 2)) * Math.PI * 2
        const radius = i % 2 === 0 ? outerRadius : innerRadius
        
        const x = Math.cos(angle) * radius
        const y = Math.sin(angle) * radius
        const z = 0
        
        vertices.push(x, y, z)
    }
    
    // Create faces
    const indices = []
    for(let i = 0; i < points * 2; i++) {
        indices.push(0, i, (i + 1) % (points * 2))
    }
    
    // Add depth by extruding
    const depthVertices = []
    for(let i = 0; i < vertices.length; i += 3) {
        depthVertices.push(
            vertices[i], vertices[i + 1], vertices[i + 2] - 0.1, // Front
            vertices[i], vertices[i + 1], vertices[i + 2] + 0.1  // Back
        )
    }
    
    // Create side faces
    for(let i = 0; i < points * 2; i++) {
        const next = (i + 1) % (points * 2)
        indices.push(
            i * 2, next * 2, i * 2 + 1,
            next * 2, next * 2 + 1, i * 2 + 1
        )
    }
    
    geometry.setAttribute('position', new THREE.Float32BufferAttribute(depthVertices, 3))
    geometry.setIndex(indices)
    geometry.computeVertexNormals()
    
    return geometry
}

/**
 * Create Materials
 */
const materials = {
    nameGold: new THREE.MeshStandardMaterial({
        color: parameters.nameColor,
        metalness: parameters.metalness,
        roughness: parameters.roughness,
        emissive: 0xffaa00,
        emissiveIntensity: 0.3
    }),
    starBlue: new THREE.MeshStandardMaterial({
        color: parameters.starColor,
        metalness: 0.7,
        roughness: 0.3,
        emissive: 0x4a90e2,
        emissiveIntensity: 0.2
    }),
    starGlow: new THREE.SpriteMaterial({
        map: starGlowTexture,
        color: parameters.starColor,
        transparent: true,
        blending: THREE.AdditiveBlending,
        opacity: 0.8
    })
}

/**
 * Create Stars
 */
const starGroup = new THREE.Group()
scene.add(starGroup)

const starMeshes = []
const starSprites = []

function createStar(x, y, z, size = 1, isGold = false) {
    const starGeometry = createStarGeometry(5, 0.25 * size, 0.08 * size)
    const material = isGold ? materials.nameGold : materials.starBlue
    const star = new THREE.Mesh(starGeometry, material)
    
    // Add glow sprite
    const spriteMaterial = starGlowTexture ? new THREE.SpriteMaterial({
        map: starGlowTexture,
        color: isGold ? 0xffd700 : parameters.starColor,
        transparent: true,
        blending: THREE.AdditiveBlending,
        opacity: 0.6
    }) : null
    
    let sprite = null
    if (spriteMaterial) {
        sprite = new THREE.Sprite(spriteMaterial)
        sprite.scale.set(1.5 * size, 1.5 * size, 1)
        sprite.position.set(x, y, z)
        starGroup.add(sprite)
    }
    
    star.position.set(x, y, z)
    starGroup.add(star)
    
    // Store star properties
    star.userData = {
        originalPos: new THREE.Vector3(x, y, z),
        speed: Math.random() * 0.8 + 0.5,
        rotationSpeed: (Math.random() - 0.5) * 0.03,
        twinkleSpeed: Math.random() * 0.02 + 0.01,
        twinklePhase: Math.random() * Math.PI * 2,
        floatRadius: Math.random() * 2 + 1,
        orbitSpeed: Math.random() * 0.5 + 0.2,
        isGold: isGold
    }
    
    starMeshes.push(star)
    if (sprite) starSprites.push({ star, sprite })
    
    return star
}

// Create gold stars (fewer, more prominent)
for(let i = 0; i < 20; i++) {
    createStar(
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 30,
        (Math.random() - 0.5) * 30,
        Math.random() * 0.6 + 0.4,
        true
    )
}

// Create blue stars
for(let i = 0; i < parameters.starCount; i++) {
    createStar(
        (Math.random() - 0.5) * 50,
        (Math.random() - 0.5) * 50,
        (Math.random() - 0.5) * 50,
        Math.random() * 0.4 + 0.2,
        false
    )
}

/**
 * Add Distant Star Field
 */
const starFieldGeometry = new THREE.BufferGeometry()
const starFieldCount = 3000
const starFieldPositions = new Float32Array(starFieldCount * 3)
const starFieldColors = new Float32Array(starFieldCount * 3)

for(let i = 0; i < starFieldCount * 3; i += 3) {
    starFieldPositions[i] = (Math.random() - 0.5) * 200
    starFieldPositions[i + 1] = (Math.random() - 0.5) * 200
    starFieldPositions[i + 2] = (Math.random() - 0.5) * 200
    
    const color = Math.random() > 0.7 ? 
        new THREE.Color(0xffd700) : // Gold
        new THREE.Color(0x4a90e2)   // Blue
    
    starFieldColors[i] = color.r
    starFieldColors[i + 1] = color.g
    starFieldColors[i + 2] = color.b
}

starFieldGeometry.setAttribute('position', new THREE.BufferAttribute(starFieldPositions, 3))
starFieldGeometry.setAttribute('color', new THREE.BufferAttribute(starFieldColors, 3))

const starFieldMaterial = new THREE.PointsMaterial({
    size: 0.1,
    sizeAttenuation: true,
    vertexColors: true,
    transparent: true
})

const starField = new THREE.Points(starFieldGeometry, starFieldMaterial)
scene.add(starField)

/**
 * 3D Name Text - JAY MARK MONTECILLO
 */
const fontLoader = new FontLoader()
let nameText = null
let nameGlow = null

fontLoader.load(
    '/fonts/helvetiker_regular.typeface.json',
    (font) => {
        // First Name: JAY
        const firstNameGeometry = new TextGeometry(
            'JAY',
            {
                font: font,
                size: 0.8,
                height: 0.3,
                curveSegments: 12,
                bevelEnabled: true,
                bevelThickness: 0.05,
                bevelSize: 0.03,
                bevelOffset: 0,
                bevelSegments: 5
            }
        )
        firstNameGeometry.center()
        
        // Middle Name: MARK
        const middleNameGeometry = new TextGeometry(
            'MARK',
            {
                font: font,
                size: 0.8,
                height: 0.3,
                curveSegments: 12,
                bevelEnabled: true,
                bevelThickness: 0.05,
                bevelSize: 0.03,
                bevelOffset: 0,
                bevelSegments: 5
            }
        )
        middleNameGeometry.center()
        
        // Last Name: MONTECILLO
        const lastNameGeometry = new TextGeometry(
            'MONTECILLO',
            {
                font: font,
                size: 0.7,
                height: 0.3,
                curveSegments: 12,
                bevelEnabled: true,
                bevelThickness: 0.05,
                bevelSize: 0.03,
                bevelOffset: 0,
                bevelSegments: 5
            }
        )
        lastNameGeometry.center()
        
        // Create name group
        const nameGroup = new THREE.Group()
        
        // Position names in a vertical layout
        const firstName = new THREE.Mesh(firstNameGeometry, materials.nameGold.clone())
        firstName.position.y = 2
        
        const middleName = new THREE.Mesh(middleNameGeometry, materials.nameGold.clone())
        
        const lastName = new THREE.Mesh(lastNameGeometry, materials.nameGold.clone())
        lastName.position.y = -2
        
        nameGroup.add(firstName)
        nameGroup.add(middleName)
        nameGroup.add(lastName)
        
        // Add glow effect
        if (parameters.nameGlow) {
            nameGlow = new THREE.PointLight(0xffd700, 3, 15)
            nameGlow.position.set(0, 0, 3)
            nameGroup.add(nameGlow)
            
            // Add additional colored glows
            const blueGlow = new THREE.PointLight(0x4a90e2, 2, 10)
            blueGlow.position.set(2, 0, 2)
            nameGroup.add(blueGlow)
            
            const purpleGlow = new THREE.PointLight(0x9b4dca, 1.5, 8)
            purpleGlow.position.set(-2, 1, 1)
            nameGroup.add(purpleGlow)
        }
        
        scene.add(nameGroup)
        nameText = nameGroup
        
        // Create orbiting stars around the name
        for(let i = 0; i < 8; i++) {
            const angle = (i / 8) * Math.PI * 2
            const radius = 4
            
            createStar(
                Math.cos(angle) * radius,
                Math.sin(angle) * radius,
                0,
                0.5,
                true
            )
        }
    }
)

/**
 * Lights
 */
const ambientLight = new THREE.AmbientLight(0x222222, 0.3)
scene.add(ambientLight)

const mainLight = new THREE.DirectionalLight(0xffffff, 0.8)
mainLight.position.set(10, 10, 10)
scene.add(mainLight)

// Add colorful point lights
const coloredLights = []
const lightColors = [0xffd700, 0x4a90e2, 0x9b4dca, 0x00ffaa]

for(let i = 0; i < lightColors.length; i++) {
    const light = new THREE.PointLight(lightColors[i], 0.5, 20)
    light.position.set(
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15,
        (Math.random() - 0.5) * 15
    )
    scene.add(light)
    coloredLights.push(light)
}

/**
 * Debug UI Controls
 */
const nameFolder = gui.addFolder('Name Settings')
nameFolder.addColor(parameters, 'nameColor').onChange(() => {
    materials.nameGold.color.set(parameters.nameColor)
}).name('Name Color')
nameFolder.add(materials.nameGold, 'metalness', 0, 1, 0.01).name('Name Metalness')
nameFolder.add(materials.nameGold, 'roughness', 0, 1, 0.01).name('Name Roughness')
nameFolder.add(parameters, 'nameGlow').onChange((value) => {
    if (nameGlow) nameGlow.visible = value
}).name('Name Glow')
nameFolder.add(parameters, 'nameRotation').name('Rotate Name')
nameFolder.open()

const starFolder = gui.addFolder('Star Settings')
starFolder.add(parameters, 'starCount', 10, 500, 1).name('Star Count')
starFolder.addColor(parameters, 'starColor').onChange(() => {
    materials.starBlue.color.set(parameters.starColor)
    materials.starBlue.emissive.set(parameters.starColor)
}).name('Star Color')
starFolder.add(parameters, 'starSpeed', 0, 2, 0.1).name('Star Speed')
starFolder.add(parameters, 'starTwinkle').name('Star Twinkle')
starFolder.open()

const sceneFolder = gui.addFolder('Scene Settings')
sceneFolder.addColor(parameters, 'backgroundColor').onChange(() => {
    renderer.setClearColor(parameters.backgroundColor, 1)
    scene.fog.color.set(parameters.backgroundColor)
}).name('Background Color')
sceneFolder.add(parameters, 'spinStars').name('Spin All Stars')
sceneFolder.open()

const lightFolder = gui.addFolder('Light Settings')
lightFolder.add(ambientLight, 'intensity', 0, 1, 0.1).name('Ambient Light')
lightFolder.add(mainLight, 'intensity', 0, 2, 0.1).name('Main Light')
lightFolder.open()

/**
 * Sizes
 */
const sizes = {
    width: window.innerWidth,
    height: window.innerHeight
}

window.addEventListener('resize', () => {
    sizes.width = window.innerWidth
    sizes.height = window.innerHeight

    camera.aspect = sizes.width / sizes.height
    camera.updateProjectionMatrix()

    renderer.setSize(sizes.width, sizes.height)
    renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
})

/**
 * Camera
 */
const camera = new THREE.PerspectiveCamera(75, sizes.width / sizes.height, 0.1, 200)
camera.position.set(8, 5, 12)

// Controls
const controls = new OrbitControls(camera, canvas)
controls.enableDamping = true
controls.maxDistance = 40
controls.minDistance = 5

/**
 * Renderer
 */
const renderer = new THREE.WebGLRenderer({
    canvas: canvas,
    antialias: true
})
renderer.setSize(sizes.width, sizes.height)
renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
renderer.setClearColor(parameters.backgroundColor, 1)

/**
 * Fullscreen
 */
window.addEventListener('dblclick', () => {
    const fullscreenElement = document.fullscreenElement || document.webkitFullscreenElement
    
    if(!fullscreenElement) {
        if(canvas.requestFullscreen) {
            canvas.requestFullscreen()
        } else if(canvas.webkitRequestFullscreen) {
            canvas.webkitRequestFullscreen()
        }
    } else {
        if(document.exitFullscreen) {
            document.exitFullscreen()
        } else if(document.webkitExitFullscreen) {
            document.webkitExitFullscreen()
        }
    }
})

/**
 * Animate
 */
const clock = new THREE.Clock()

const tick = () => {
    const elapsedTime = clock.getElapsedTime()
    
    // Rotate star group slowly
    starGroup.rotation.y = elapsedTime * 0.05
    
    // Animate individual stars
    starMeshes.forEach((star, index) => {
        // Orbit around original position
        const orbitX = Math.cos(elapsedTime * star.userData.orbitSpeed + star.userData.twinklePhase) * star.userData.floatRadius
        const orbitY = Math.sin(elapsedTime * star.userData.speed + star.userData.twinklePhase) * star.userData.floatRadius
        
        star.position.x = star.userData.originalPos.x + orbitX
        star.position.y = star.userData.originalPos.y + orbitY
        
        // Twinkle scale
        if (parameters.starTwinkle) {
            const scale = 1 + Math.sin(elapsedTime * star.userData.twinkleSpeed * 2 + index) * 0.2
            star.scale.setScalar(scale)
        }
        
        // Rotate
        star.rotation.x += star.userData.rotationSpeed
        star.rotation.y += star.userData.rotationSpeed * 0.7
        
        // Update sprite if exists
        const spriteData = starSprites.find(s => s.star === star)
        if (spriteData && spriteData.sprite) {
            spriteData.sprite.position.copy(star.position)
            if (parameters.starTwinkle) {
                const spriteScale = 1 + Math.sin(elapsedTime * star.userData.twinkleSpeed + index) * 0.3
                spriteData.sprite.scale.setScalar(spriteScale * 1.5)
            }
        }
    })
    
    // Rotate name if enabled
    if (nameText && parameters.nameRotation) {
        nameText.rotation.y = elapsedTime * 0.2
        nameText.position.y = Math.sin(elapsedTime * 0.5) * 0.3
    }
    
    // Animate colored lights
    coloredLights.forEach((light, index) => {
        light.position.x = Math.cos(elapsedTime * 0.3 + index) * 10
        light.position.z = Math.sin(elapsedTime * 0.4 + index) * 10
        light.intensity = 0.3 + Math.sin(elapsedTime * 2 + index) * 0.2
    })
    
    // Slowly rotate star field
    starField.rotation.y = elapsedTime * 0.01
    
    // Update controls
    controls.update()
    
    // Render
    renderer.render(scene, camera)
    
    // Call tick again on the next frame
    window.requestAnimationFrame(tick)
}

tick()