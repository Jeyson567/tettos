import { mkdir } from "node:fs/promises";
import sharp from "sharp";

const origen = "01_Recursos_Visuales";
const destino = "public/assets/servicios";
await mkdir(destino, { recursive: true });
await mkdir("public/assets", { recursive: true });

const pares = [
  ["01_Lavado_de_chasis.jpg", "lavado-chasis.jpg"],
  ["02_Hidratacion_de_vestiduras_de_cuero.jpg", "hidratacion-cuero.jpg"],
  ["03_Servicio_Basico_2.0.jpg", "paquete-basico.jpg"],
  ["04_Limpieza_de_motor.jpg", "limpieza-motor.jpg"],
  ["05_Servicio_Premium_2.0.jpg", "paquete-premium.jpg"],
  ["06_Limpieza_de_vestiduras_de_cuero_claro.jpg", "cuero-claro.jpg"],
  ["07_Prelavado_motocicleta.jpg", "prelavado-motocicleta.jpg"],
  ["09_Servicio_Plus_2.0.jpg", "paquete-plus.jpg"],
  ["10_Limpieza_de_motor_a_vapor.jpg", "limpieza-motor-vapor.jpg"],
  ["11_Aplicacion_APC.jpg", "aplicacion-apc.jpg"],
  ["12_Servicio_2.0.jpg", "paquete-2-0.jpg"],
  ["13_Limpieza_profunda_de_alfombras.jpg", "limpieza-alfombras.jpg"],
  ["14_Servicio_Fresh_2.0.jpg", "paquete-fresh.jpg"],
  ["15_Hidratacion_de_plasticos.jpg", "hidratacion-plasticos.jpg"],
  ["16_Encerado_de_carro.jpg", "encerado.jpg"],
  ["17_Pre_lavado_vehiculo.jpg", "prelavado.jpg"],
];

for (const [entrada, salida] of pares) {
  await sharp(`${origen}/${entrada}`)
    .rotate()
    .resize({ width: 1200, withoutEnlargement: true })
    .jpeg({ quality: 76, mozjpeg: true })
    .toFile(`${destino}/${salida}`);
}

await sharp(`${origen}/08_Logo_Tettos_Car_Wash.jpg`)
  .rotate()
  .resize({ width: 720, withoutEnlargement: true })
  .jpeg({ quality: 86, mozjpeg: true })
  .toFile("public/assets/logo.jpg");

console.log("Imágenes optimizadas sin modificar los originales.");
