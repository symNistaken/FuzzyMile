// Haritanın üstünde giden 3B araba: three.js + MapLibre özel katmanı.
// Model: Kenney "Car Kit" (CC0), assets/model/. Araba, harita ölçeğinde görünür olsun diye
// gerçek boyutuyla değil ekranda sabit büyüklükte (oyuncak araba gibi) çizilir.
const MODEL = "assets/model/sedan.glb";
const EKRAN_BOYU_PX = 54; // arabanın ekrandaki yaklaşık uzunluğu

export async function araba3bKur(map, ml) {
  let THREE, GLTFLoader;
  try {
    THREE = await import("three");
    ({ GLTFLoader } = await import("three/addons/loaders/GLTFLoader.js"));
  } catch (h) {
    console.warn("three.js yüklenemedi:", h.message);
    return null;
  }

  const gltf = await new GLTFLoader().loadAsync(MODEL).catch((h) => { console.warn("Model yüklenemedi:", h.message); return null; });
  if (!gltf) return null;

  // Modeli ortala, tabanını y = 0'a oturt ve uzunluğunu 1 birime ölçekle.
  const model = gltf.scene;
  const kutu = new THREE.Box3().setFromObject(model);
  const boy = kutu.getSize(new THREE.Vector3());
  const merkez = kutu.getCenter(new THREE.Vector3());
  const uzunluk = Math.max(boy.x, boy.z);
  model.position.set(-merkez.x, -kutu.min.y, -merkez.z);
  const tutucu = new THREE.Group();
  tutucu.add(model);
  tutucu.scale.setScalar(1 / uzunluk);

  const sahne = new THREE.Scene();
  sahne.add(tutucu);
  sahne.add(new THREE.HemisphereLight(0xffffff, 0x667766, 2.2));
  const gunes = new THREE.DirectionalLight(0xffffff, 2.4);
  gunes.position.set(0.6, 1, 0.4);
  sahne.add(gunes);

  const kamera = new THREE.Camera();
  let renderer = null;
  let konum = null, yon = 0, gorunur = false;

  map.addLayer({
    id: "araba-3b",
    type: "custom",
    renderingMode: "3d",
    onAdd(_, gl) {
      renderer = new THREE.WebGLRenderer({ canvas: map.getCanvas(), context: gl, antialias: true });
      renderer.autoClear = false;
    },
    render(_, secenek) {
      if (!gorunur || !konum) return;
      const lat = konum[1];
      // Ekranda sabit boy: bir pikselin kaç metre olduğunu yakınlaştırmaya göre hesapla.
      const metrePiksel = (40075016.686 * Math.cos((lat * Math.PI) / 180)) / (512 * 2 ** map.getZoom());
      const metre = EKRAN_BOYU_PX * metrePiksel;
      const zemin = map.queryTerrainElevation?.(konum) ?? 0;
      const m = ml.MercatorCoordinate.fromLngLat(konum, zemin);
      const olcek = metre * m.meterInMercatorCoordinateUnits();
      const donus = new THREE.Matrix4().makeRotationY(-yon * Math.PI / 180 + Math.PI); // model +Z'ye bakıyor
      const dik = new THREE.Matrix4().makeRotationX(Math.PI / 2); // three.js y-yukarı → harita z-yukarı
      const l = new THREE.Matrix4().makeTranslation(m.x, m.y, m.z).scale(new THREE.Vector3(olcek, -olcek, olcek)).multiply(dik).multiply(donus);
      kamera.projectionMatrix = new THREE.Matrix4().fromArray(secenek.defaultProjectionData.mainMatrix).multiply(l);
      renderer.resetState();
      renderer.render(sahne, kamera);
    },
  });

  return {
    konumla(nokta, aci) {
      konum = nokta;
      yon = aci;
      gorunur = true;
      map.triggerRepaint();
    },
  };
}
