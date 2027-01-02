// 只打包 3D 實驗台用得到的類別（esbuild tree-shaking），掛成全域 THREE
export {
  REVISION, WebGLRenderer, Scene, PerspectiveCamera, Group, Object3D, Mesh, InstancedMesh, Line, LineSegments, Points, Sprite,
  BufferGeometry, Float32BufferAttribute, BufferAttribute, InstancedBufferAttribute,
  BoxGeometry, SphereGeometry, CylinderGeometry, ConeGeometry, TorusGeometry, TubeGeometry, PlaneGeometry, CircleGeometry, RingGeometry, LatheGeometry, ExtrudeGeometry, CapsuleGeometry,
  Shape, Path, CatmullRomCurve3, Curve,
  Vector2, Vector3, Quaternion, Matrix4, Euler, Color, Box3, Raycaster,
  MeshStandardMaterial, MeshPhysicalMaterial, MeshBasicMaterial, ShadowMaterial, LineBasicMaterial, PointsMaterial, ShaderMaterial, SpriteMaterial,
  CanvasTexture, DataTexture, CompressedCubeTexture, HalfFloatType, LinearSRGBColorSpace, DataUtils, SRGBColorSpace, NoColorSpace, RepeatWrapping, ClampToEdgeWrapping, LinearFilter, LinearMipmapLinearFilter, RGBAFormat, UnsignedByteType,
  DirectionalLight, HemisphereLight, SpotLight, PointLight, AmbientLight,
  PMREMGenerator, DoubleSide, BackSide, FrontSide, AdditiveBlending, NormalBlending, DynamicDrawUsage,
  PCFShadowMap, VSMShadowMap, ACESFilmicToneMapping, AgXToneMapping, NeutralToneMapping, MathUtils
} from "three";
export { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";
