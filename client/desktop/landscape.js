// Seeded ink illustration. Cache the raster across draws.
function panorama() {
  const el = document.createElement("canvas");
  el.width = 2000;
  el.height = 560;
  const c = el.getContext("2d");
  c.scale(2, 2);
  let seed = 483;
  const rand = () => (seed = (seed * 16807) % 2147483647) / 2147483647;
  function line(points, color, width = 1, fill = false) {
    c.beginPath();
    points.forEach(([x, y]) => c.lineTo(x, y));
    c.strokeStyle = c.fillStyle = color;
    c.lineWidth = width;
    fill ? c.fill() : c.stroke();
  }
  c.fillStyle = "#f3efe2";
  c.fillRect(0, 0, 1000, 280);
  c.fillStyle = "#db7652";
  c.beginPath();
  c.arc(767, 76, 36, 0, 7);
  c.fill();
  function pine(x, y, h, color) {
    line(
      [
        [x, y],
        [x - h * 0.02, y - h * 0.7],
        [x, y - h],
      ],
      color,
      h * 0.018,
    );
    for (let i = 0; i < 26; i++) {
      let d = rand() * 0.8,
        w =
          (0.03 + d * 0.21) *
          h *
          (0.35 + rand() * 0.7) *
          (rand() < 0.5 ? -1 : 1),
        v = y - h + d * h;
      line(
        [
          [x, v],
          [x + w, v + h * 0.07],
          [x, v + h * 0.05],
        ],
        color,
        1,
        true,
      );
      for (let j = 0; j < 9; j++) {
        let xx = x + w * rand(),
          yy = v + rand() * h * 0.08;
        line(
          [
            [xx, yy],
            [xx + w * 0.25, yy - h * 0.035],
          ],
          color,
          h * 0.025,
        );
      }
    }
  }
  function ridge(ys, color, trees = 0) {
    let noise = 0,
      pts = [];
    for (let x = 0; x < 1000; x++) {
      let pos = (x / 1000) * (ys.length - 1),
        i = Math.floor(pos);
      noise = noise * 0.94 + (rand() - 0.5) * 4;
      const y =
        ys[i] +
        (ys[i + 1] - ys[i]) * (pos - i) +
        noise +
        Math.sin(x * 0.08) * 2;
      pts.push([x, y]);
      if (trees && rand() < 0.15) pine(x, y + 3, trees * (0.2 + rand()), color);
    }
    let g = c.createLinearGradient(0, Math.min(...ys), 0, Math.max(...ys) + 25);
    g.addColorStop(0, color);
    g.addColorStop(1, "#f1eee1");
    line([[0, 285], ...pts, [1000, 285]], g, 1, true);
    for (let i = 0; i < 4500; i++) {
      const [x, y] = pts[Math.floor(rand() * 1000)];
      line(
        [
          [x, y],
          [x - 25 * rand(), y + rand() * 60],
        ],
        "rgba(36,63,57,.024)",
        0.8,
      );
    }
  }
  ridge(
    [230, 190, 205, 150, 182, 110, 144, 77, 113, 129, 95, 126, 52, 86, 46, 100],
    "#a3b2a4",
  );
  ridge(
    [
      245, 218, 191, 215, 169, 160, 188, 148, 97, 123, 171, 160, 136, 106, 134,
      84, 66,
    ],
    "#779589",
    8,
  );
  ridge(
    [
      282, 263, 251, 230, 218, 190, 220, 188, 168, 142, 175, 193, 204, 170, 159,
      120, 91,
    ],
    "#476f63",
    15,
  );
  for (let i = 0; i < 220; i++) {
    let y = 216 + rand() * 70,
      x = rand() * 1000;
    line(
      [
        [x, y],
        [x + rand() * 48, y],
      ],
      "#6b897b33",
      0.6,
    );
  }
  ridge(
    [
      345, 340, 320, 300, 290, 270, 240, 214, 226, 248, 278, 305, 315, 289, 224,
      193, 163,
    ],
    "#244d44",
    20,
  );
  for (let i = 0; i < 23; i++) {
    let x = 867 + rand() * 140;
    pine(x, 282 - (x - 867) * 0.68, 15 + rand() * 74, "#21483f");
  }
  for (let [x, y, w] of [
    [628, 69, 7],
    [648, 57, 10],
    [666, 68, 6],
    [606, 78, 4],
    [675, 49, 4],
  ]) {
    line(
      [
        [x - w, y - 3],
        [x - 2, y - 1],
        [x, y + 2],
        [x + 3, y - 2],
        [x + w, y - 4],
      ],
      "#314d44",
      1.3,
    );
  }
  // A single skiff and its reflection
  line(
    [
      [724, 238],
      [730, 242],
      [753, 242],
      [760, 237],
      [750, 239],
      [733, 239],
    ],
    "#324f45",
    1,
    true,
  );
  line(
    [
      [741, 239],
      [743, 227],
      [746, 231],
      [747, 239],
    ],
    "#324f45",
    1,
    true,
  );
  line(
    [
      [739, 228],
      [744, 225],
      [749, 228],
    ],
    "#324f45",
    1,
    true,
  );
  line(
    [
      [744, 231],
      [758, 245],
    ],
    "#324f45",
  );
  for (let i = 0; i < 10; i++) {
    let x = 727 + rand() * 20;
    line(
      [
        [x, 244 + i],
        [x + rand() * 16, 244 + i],
      ],
      "#375b504d",
      0.6,
    );
  }
  const fade = c.createLinearGradient(235, 0, 640, 0);
  fade.addColorStop(0, "#f3efe2");
  fade.addColorStop(1, "#f3efe200");
  c.fillStyle = fade;
  c.fillRect(0, 0, 1000, 280);
  let im = c.getImageData(0, 0, 2000, 560);
  for (let i = 0; i < im.data.length; i += 4) {
    let n = (rand() - 0.5) * 13;
    for (let j = 0; j < 3; j++) im.data[i + j] += n;
  }
  c.putImageData(im, 0, 0);
  return el.toDataURL("image/jpeg", 0.94);
}
