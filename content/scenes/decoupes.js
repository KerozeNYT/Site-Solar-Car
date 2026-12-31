// Where each cut-out sits in its photo, in fractions of the photo: written by scripts/decoupes.py
// (`car`: the car itself; `file`: the file, shadow included; `size`: the photo; `px`: the file;
// `line`: the height at which a closed band shows the photo; `near`: what a phone shows of it;
// `own`: the photo behind it is here too, without its labels)
export default {
 "porsche-panamera-vitres-teintees": {
  "size": [1280, 1707],
  "car": [0.0703, 0.4212, 0.9172, 0.7645],
  "file": [0.0047, 0.3966, 0.9828, 0.8137],
  "px": [1252, 712],
  "line": 0.585
 },
 "bmw-serie-2-ciel-etoile": {
  "size": [1280, 1707],
  "car": [0.0633, 0.0299, 0.7484, 0.5214],
  "file": [0.0602, 0.0275, 0.7516, 0.5237],
  "px": [885, 847],
  "line": 0.335,
  "near": [0.14, 0.15, 0.7, 0.4],
  "soft": 1
 },
 "volvo-xc90-phares-avant-apres": {
  "size": [1280, 1707],
  "car": [0.0781, 0.2999, 0.907, 0.6702],
  "file": [0.0125, 0.2753, 0.9727, 0.7194],
  "px": [1229, 758],
  "line": 0.49,
  "near": [0.0781, 0.272, 0.907, 0.6423],
  "own": 1
 },
 "bmw-covering-or-chrome": {
  "size": [1280, 1920],
  "car": [0.1219, 0.3979, 0.8812, 0.7245],
  "file": [0.0563, 0.376, 0.9469, 0.7682],
  "px": [1140, 753],
  "line": 0.561
 },
 "porsche-911-detailing": {
  "size": [1280, 1707],
  "car": [0.0414, 0.4558, 0.9086, 0.8295],
  "file": [-0.0242, 0.4312, 0.9742, 0.8787],
  "px": [1278, 764],
  "line": 0.613
 },
 "peugeot-206-feux-arriere-fonces": {
  "size": [1280, 1707],
  "car": [0.0469, 0.338, 0.9211, 0.8125],
  "file": [-0.0187, 0.3134, 0.9867, 0.8617],
  "px": [1287, 936],
  "line": 0.56
 }
};
