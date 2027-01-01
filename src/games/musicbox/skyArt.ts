export type Wonder = {
  x: number;
  y: number;
  born: number;
  at: number;
  seed: number;
  kind: "school" | "bird" | "flower" | "planet" | "comet" | "sun";
};
type World = {
  distance: number;
  last: number;
  x: number;
  y: number;
  wonders: Wonder[];
};
const { PI, sin, cos } = Math,
  tau = 2 * PI;
const clamp = (x: number) => Math.max(0, Math.min(1, x));
const wrap = (v: number, n: number) => ((v % n) + n) % n;
const ink = "#293055",
  cream = "#fff6db",
  gold = "#ffc643",
  coral = "#ff6358";
function mix(a: number[], b: number[], f: number) {
  return (
    "rgb(" + a.map((v, i) => Math.round(v + (b[i] - v) * f)).join(",") + ")"
  );
}

export function drawJourney(
  c: CanvasRenderingContext2D,
  W: number,
  H: number,
  now: number,
  w: World,
  length: number,
) {
  const t = now / 1000,
    d = w.distance,
    phase = (tau * d) / length;
  const high = (1 - cos(phase)) / 2,
    night = clamp((high - 0.12) * 1.37);
  const u = Math.min(H / 740, W / 690),
    age = (now - w.last) / 1000,
    hop = age < 0.52 ? sin((PI * age) / 0.52) : 0;
  type Paint = string | CanvasGradient;
  function gradient(y: number, h: number, a: string, b: string) {
    const g = c.createLinearGradient(0, y, 0, y + h);
    g.addColorStop(0, a);
    g.addColorStop(1, b);
    return g;
  }
  function at(x: number, y: number, s = 1, r = 0) {
    c.save();
    c.translate(x, y);
    c.rotate(r);
    c.scale(s, s);
  }
  function end() {
    c.restore();
  }
  function oval(
    x: number,
    y: number,
    a: number,
    b: number,
    color: Paint,
    r = 0,
  ) {
    c.beginPath();
    c.ellipse(x, y, a, b, r, 0, tau);
    c.fillStyle = color;
    c.fill();
  }
  function shape(path: string, color: Paint) {
    c.fillStyle = color;
    c.fill(new Path2D(path));
  }
  function line(path: string, color: Paint, width: number) {
    c.lineWidth = width;
    c.strokeStyle = color;
    c.lineCap = "round";
    c.stroke(new Path2D(path));
  }
  function star(x: number, y: number, r: number, color: string) {
    at(x, y, r / 10);
    shape("M0 -12Q1 -1 10 0Q1 1 0 12Q-1 1 -10 0Q-1 -1 0 -12", color);
    end();
  }
  function face(x: number, y: number, s: number, joy = false) {
    at(x, y, s);
    for (const side of [-1, 1]) {
      oval(26 * side, 9, 8, 4, "#ff8989");
      if (joy) line("M" + (side * 17 - 5) + " 1q5 -10 10 0", ink, 3.8);
      else {
        oval(17 * side, 0, 4.4, 6, ink);
        oval(17 * side + 1, -2, 1.6, 1.6, "white");
      }
    }
    if (joy) {
      oval(0, 9, 6, 7, ink);
      oval(0, 12, 4, 3, "#ff7983");
    } else line("M-5 6Q0 13 5 6", ink, 2.8);
    end();
  }
  function cloud(x: number, y: number, s: number) {
    at(x, y, s);
    oval(-45, 0, 49, 24, cream);
    oval(2, -17, 45, 41, cream);
    oval(51, -2, 39, 24, cream);
    oval(8, 9, 71, 19, cream);
    end();
  }
  function planet(x: number, y: number, s: number) {
    at(x, y, s, -0.32);
    oval(0, 0, 90, 90, gradient(-90, 180, "#ffb482", "#df598b"));
    line("M-83 -29Q0 0 83 -29", "#ffc295", 9);
    line("M-68 -50Q0 -30 68 -50", "#ffdcab", 5);
    line("M-86 -15C-300 55 300 55 86 -15", "#ffe695", 13);
    face(0, -4, 1.5, hop > 0.6);
    end();
  }
  const sky = gradient(
    0,
    H,
    mix([66, 185, 231], [24, 19, 76], night),
    mix([255, 238, 180], [98, 70, 166], night),
  );
  sky.addColorStop(0.58, mix([151, 229, 236], [44, 44, 125], night));
  c.fillStyle = sky;
  c.fillRect(0, 0, W, H);
  for (let i = 0; i < 105; i++) {
    const x = wrap(i * 731.5 - d * 9 * u, W),
      y = wrap(i * i * 91.7 + high * H * 0.37, H);
    star(x, y, (1.2 + night * 5) * (1 + 0.45 * sin(t * 2 + i)) * u, cream);
  }
  at(W * 0.79 - 140 * u * sin(phase), H * (0.21 + 0.1 * high), u);
  if (night < 1) {
    c.globalAlpha = 1 - night;
    for (let i = 0; i < 12; i++) {
      at(0, 0, 1, (i * PI) / 6 + t * 0.05);
      oval(0, -99, 6, 14, gold);
      end();
    }
    oval(0, 0, 76, 76, gradient(-76, 152, "#fff5a4", "#ffbc43"));
    face(0, 2, 1.52, hop > 0.5);
  }
  if (night > 0) {
    c.globalAlpha = night;
    planet(0, 0, 1.12);
  }
  end();
  // The camera rises through the foothills. Each ridge travels at its own depth.
  for (let i = 0; i < 7; i++) {
    at(
      wrap((i * W) / 4 - d * 27 * u - t * 10 * u, W * 1.75) - W * 0.25,
      H * (0.18 + (i % 3) * 0.14 + high * 1.1),
      u,
    );
    c.globalAlpha = 0.78;
    cloud(0, 0, 0.53 + (i % 4) * 0.21);
    end();
  }
  for (let layer = 0; layer < 2; layer++) {
    const span = 240 * u,
      shift = d * (36 + layer * 22) * u;
    for (
      let i = Math.floor(shift / span) - 2;
      i <= (W + shift) / span + 2;
      i++
    ) {
      const y =
        H * (0.45 + layer * 0.13 + high * 0.84 + 0.08 * sin(i * 2 + layer));
      at(i * span - shift, y, u);
      shape(
        "M-250 430L-23 23Q0 -20 23 23L250 430Z",
        layer ? "#608bb5" : "#93bad1",
      );
      shape("M0 3Q12 4 23 23L250 430H40Z", layer ? "#5074a3" : "#83a9c9");
      shape(
        "M-65 98L-23 23Q0 -20 23 23L65 98L27 74L11 103L-17 67L-29 84Z",
        "#fff7e9",
      );
      end();
    }
  }
  function flower(x: number, y: number, s: number, hue: string) {
    at(x, y, s, 0.14 * sin(t * 2 + x));
    line("M0 0Q-9 -25 0 -55", "#317d67", 6);
    oval(10, -20, 17, 7, "#409962", -0.6);
    for (let i = 0; i < 6; i++) {
      at(0, -55, 1, (i * PI) / 3);
      oval(0, -12, 9, 13, hue);
      end();
    }
    oval(0, -55, 10, 10, gold);
    end();
  }
  for (let j = 0; j < 3; j++) {
    const shift = d * (77 + j * 40) * u;
    const hill = (x: number) =>
      H *
      (0.68 +
        0.12 * j +
        high * 1.25 +
        0.048 * sin((x + shift) / (158 * u) + j * 2));
    c.beginPath();
    c.moveTo(0, H);
    for (let x = 0; x < W + 12; x += 10) c.lineTo(x, hill(x));
    c.lineTo(W, H);
    c.closePath();
    c.fillStyle = ["#61b899", "#a8d96b", "#53b77a"][j];
    c.fill();
    const gap = [330, 176, 49][j] * u;
    for (let i = Math.floor(shift / gap) - 1; i < (W + shift) / gap + 1; i++) {
      const x = i * gap - shift,
        y = hill(x);
      if (y > H + 200 * u) continue;
      at(x, y, u);
      if (j === 0 && i % 3 === 0) {
        shape("M-34 8L-21 -104H21L34 8Z", cream);
        shape("M-33 -94L0 -137L33 -94Z", coral);
        oval(0, -12, 10, 19, "#7d5060");
        for (let k = 0; k < 4; k++) {
          at(0, -84, 1, (k * PI) / 2 + t * 0.66 + d * 0.25);
          line("M0 0V-78", ink, 4);
          shape("M0 -20V-80L-17 -74L-11 -26Z", "#fff3ca");
          end();
        }
        oval(0, -84, 10, 10, coral);
      } else if (j < 2) {
        const h = 45 + 29 * (1 + sin(i * 47));
        line("M0 4V-" + h, "#804754", 11);
        oval(0, -h, 36, h * 0.66, j ? "#238971" : "#358f87");
        oval(-11, -h * 1.24, 13, 24, "#ffffff30", 0.3);
        for (let k = 0; k < 4; k++)
          oval(
            22 * cos(k * 2),
            -h + 25 * sin(k * 2),
            5,
            5,
            j ? "#ffb345" : "#94d780",
          );
      } else
        flower(
          0,
          25 + sin(i * 32) * 20,
          0.45 + 0.18 * sin(i),
          [cream, coral, "#ffcad2"][Math.abs(i) % 3],
        );
      end();
    }
  }
  if (night > 0.3) {
    at(W * 0.14, H * (1.6 - high * 1.35), u);
    c.globalAlpha = night;
    oval(0, 0, 74, 74, "#fff2b4");
    oval(-32, -32, 14, 9, "#f8db94", -0.4);
    oval(35, 38, 18, 12, "#f8db94");
    face(0, 0, 1.2, hop > 0.7);
    end();
  }
  function whale(x: number, y: number, s: number, r: number, small = false) {
    at(x, y, s, r);
    const blue = small ? "#68d6bc" : "#32bad2";
    at(-151, -9, 1, 0.3 * sin(t * 4) + hop * 0.5);
    shape(
      "M12 8Q-10 -74 -87 -68Q-81 -16 -30 -5Q-88 -5 -86 48Q-23 58 12 8",
      blue,
    );
    end();
    shape(
      "M-170 -21Q-111 5 -91 -25C-37 -128 157 -110 176 -8C198 131 -106 144 -170 -21",
      gradient(
        -92,
        189,
        small ? "#86efd0" : "#59e1ed",
        small ? "#30a4a3" : "#3275c9",
      ),
    );
    shape("M-108 52C-40 90 51 11 174 28C140 115 -38 121 -108 52", "#fff4d8");
    for (let i = 0; i < 4; i++) {
      at(i * 23, 0);
      line("M19 53q6 18 20 26", "#f0daba", 3);
      end();
    }
    for (let i = 0; i < 6; i++)
      oval(-93 + i * 14, -8 + sin(i) * 9, 5, 4, "#b5f9ef");
    oval(95, -58, 29, 7, "#ffffff65", 0.31);
    at(-30, 32, 1, 0.26 * sin(4 * t) + hop * 0.7);
    shape("M0 0Q-58 0 -71 52Q-13 71 17 4", "#237bbd");
    end();
    face(105, -3, 1.38, hop > 0.46);
    if (!small) {
      // Pip's ears lag behind the lift, and her scarf streams in the slipstream.
      at(-13, -97 - hop * 14, 1, 0.07 * sin(t * 2));
      for (let k = 0; k < 2; k++) {
        at(-15, -25, 1, sin(t * 4 + k) * 0.14 + k * 0.22);
        shape(
          "M0 -11C-41 -33 -70 23 -125 -7L-106 10L-124 23C-62 41 -39 -9 0 11",
          k ? coral : "#d94a61",
        );
        end();
      }
      oval(0, -7, 41, 28, "#ffa737");
      oval(0, -22, 51, 14, coral);
      at(0, -65, 1, 0.14 * (w.x - 0.5) + 0.09 * sin(t * 2));
      for (const k of [-1, 1]) {
        at(k * 24, -31, 1, k * 0.24 - 0.24 - hop * 0.35);
        oval(0, -29, 15, 42, cream);
        oval(0, -32, 8, 30, "#ffb0a0");
        end();
      }
      oval(0, 0, 60, 52, cream);
      oval(0, -29, 58, 28, "#ea7740");
      for (const k of [-1, 1]) {
        oval(k * 23, -34, 22, 20, ink);
        oval(k * 23, -34, 18, 16, "#ffce69");
        oval(k * 23, -34, 14, 13, "#426082");
        oval(k * 23 - 4, -39, 6, 3, "#b2f4f4", -0.52);
      }
      face((w.x - 0.45) * 13, 7 + (w.y - 0.5) * 9, 1.38, hop > 0.3);
      end();
      oval(-37, 2, 15, 12, cream);
      at(38, -2, 1, 0.5 + hop * 0.82);
      oval(9, -7, 13, 23, cream);
      end();
      end();
    }
    end();
  }
  const pilotX = W * (0.425 + 0.058 * sin(phase * 2) + 0.09 * (w.x - 0.5));
  const pilotY =
    H * (0.57 + 0.065 * cos(phase) + 0.09 * (w.y - 0.5)) +
    u * (13 * sin(t * 2) - 34 * hop);
  for (let i = 0; i < 9; i++) {
    const k = wrap(t * 0.35 + i / 9 + d * 0.06, 1);
    at(
      pilotX - (175 + k * 202) * u,
      pilotY + (sin(i * 42) * 36 - k * 57) * u,
      u,
    );
    c.globalAlpha = 1 - k;
    oval(0, 0, 4 + 8 * k, 4 + 8 * k, "#ffffffaf");
    end();
  }
  // Each touch has an independent lifetime. Three nearby touches call a pod.
  for (const a of w.wonders) {
    const sec = (now - a.born) / 1000;
    if (sec > 3) continue;
    const f = clamp(sec / 0.25),
      lift = sin(f * PI);
    const x = a.x * W,
      y = a.y * H;
    const dx = (d - a.at) * 64 * u;
    const px =
      Math.max(42 * u, Math.min(W - 42 * u, x)) -
      (a.x < 0.22 ? -1 : 1) * dx * 0.63;
    const spread = a.kind === "flower" ? 0 : sin(a.seed * 2.4) * 55 * f;
    const py =
      Math.max(65 * u, Math.min(H - 45 * u, y + spread * u)) - 16 * u * lift;
    at(px, py, u * (0.28 + 0.72 * f + 0.2 * lift));
    c.globalAlpha = clamp(3 - sec);
    switch (a.kind) {
      case "school":
        for (let i = 0; i < 3; i++)
          whale(
            (sec * 132 - i * 72) * (a.x > 0.65 ? -1 : 1),
            -sec * 70 + sin(t * 6 + i) * 20,
            0.24 - i * 0.04,
            -0.3,
            true,
          );
        break;
      case "planet":
        planet(0, sin(t * 3) * 12, 0.48);
        break;
      case "flower":
        for (let i = -1; i <= 1; i++)
          flower(
            i * 38,
            34,
            1 - 0.35 * Math.abs(i),
            [cream, coral, "#ffaece"][i + 1],
          );
        break;
      case "sun":
        for (let j = 0; j < 8; j++) {
          at(0, 0, 1, t + (j * PI) / 4);
          oval(0, -40, 4, 9, gold);
          end();
        }
        oval(0, 0, 32, 32, "#ffe479");
        face(0, 0, 0.76, sec < 0.45);
        break;
      case "comet":
        at((a.x > 0.5 ? -1 : 1) * sec * 154, -sec * 73, 1, -0.45);
        for (let i = 0; i < 12; i++)
          star(-i * 9, 3 * sin(t * 8 + i), 14 - i, "#fff6ac");
        star(0, 0, 32, "white");
        end();
        break;
      case "bird":
        at(
          (a.x > 0.5 ? -1 : 1) * sec * 63,
          -sec * 42 + sin(t * 5 + a.seed) * 14,
        );
        oval(0, 0, 35, 29, coral);
        for (const k of [-1, 1])
          oval(35 * k, 0, 21, 10, "#ff9553", k * sin(t * 16));
        face(0, -3, 0.85, sec < 0.4);
        end();
        break;
    }
    end();
  }
  whale(
    pilotX,
    pilotY,
    u * (1.05 - 0.19 * high),
    0.056 * sin(t * 2) - hop * 0.09,
  );
  // Only the short contact flash crosses the rider.
  for (const a of w.wonders) {
    const sec = (now - a.born) / 1000;
    const x = a.x * W,
      y = a.y * H;
    if (sec < 0.5)
      for (let i = 0; i < 8; i++) {
        at(x, y, u, (i * PI) / 4);
        c.globalAlpha = 1 - sec * 2;
        star(0, 18 + 160 * sec, 10, i % 2 ? gold : "white");
        end();
      }
  }
}
