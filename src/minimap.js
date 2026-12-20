// GTA-style 1917 Toronto Radar / Minimap
export class Minimap {
  constructor(canvas) {
    this.canvas = canvas;
    this.ctx = canvas.getContext("2d");
  }

  render(playerPos, playerYaw, nunPos, waypoint, vehicles, act, t) {
    const ctx = this.ctx;
    const w = this.canvas.width;
    const h = this.canvas.height;
    ctx.clearRect(0, 0, w, h);

    // Nocturnal GTA radar backdrop
    ctx.fillStyle = "rgba(14, 17, 22, 0.92)";
    ctx.fillRect(0, 0, w, h);

    // In Act 4 (inside Ohrida Lake Restaurant), show cozy interior floorplan radar
    if (act === 4) {
      ctx.strokeStyle = "rgba(240, 198, 108, 0.45)";
      ctx.lineWidth = 2;
      ctx.strokeRect(24, 24, w - 48, h - 48);
      ctx.fillStyle = "rgba(48, 32, 20, 0.65)";
      ctx.fillRect(26, 26, w - 52, h - 52);

      // Tables
      ctx.fillStyle = "#5c3d26";
      [[w / 2, h / 2], [w * 0.3, h * 0.32], [w * 0.7, h * 0.32], [w * 0.3, h * 0.68], [w * 0.7, h * 0.68]].forEach(([tx, ty]) => {
        ctx.fillRect(tx - 8, ty - 6, 16, 12);
      });
      // Nicholas & Nun at center table
      ctx.fillStyle = "#f7c552";
      ctx.beginPath();
      ctx.arc(w / 2 - 12, h / 2, 4, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#e8eef5";
      ctx.beginPath();
      ctx.arc(w / 2 + 12, h / 2, 4, 0, Math.PI * 2);
      ctx.fill();

      ctx.fillStyle = "#e8c474";
      ctx.font = "bold 9px Georgia, serif";
      ctx.textAlign = "center";
      ctx.fillText("OHRIDA LAKE", w / 2, h - 10);
      return;
    }

    // World-to-radar transform centered on player (North-up: -Z is North/Up, +X is East/Right)
    const scale = act <= 2 ? 1.05 : 0.72;
    const cx = w / 2;
    const cy = h / 2;
    const toX = (wx) => cx + (wx - playerPos.x) * scale;
    const toY = (wz) => cy + (wz - playerPos.z) * scale;

    // Don Valley Ravine & River
    ctx.fillStyle = "rgba(20, 36, 28, 0.85)";
    ctx.fillRect(toX(18), toY(-120), 145 * scale, 260 * scale);
    ctx.fillStyle = "rgba(22, 46, 72, 0.85)";
    ctx.fillRect(toX(80), toY(-120), 22 * scale, 260 * scale);

    // Roads
    ctx.fillStyle = "#3b3f47";
    // Bloor Street
    ctx.fillRect(toX(-115), toY(-7), 132 * scale, 14 * scale);
    // Incomplete Bloor Viaduct
    ctx.fillStyle = "#5c5347";
    ctx.fillRect(toX(16), toY(-6.5), 142 * scale, 13 * scale);
    // Parliament Street
    ctx.fillStyle = "#3b3f47";
    ctx.fillRect(toX(-27), toY(-10), 14 * scale, 268 * scale);
    // Rosedale Avenue
    ctx.fillRect(toX(-100), toY(-52), 108 * scale, 9 * scale);
    ctx.fillRect(toX(-24), toY(-50), 8 * scale, 50 * scale);
    // Cabbagetown cross streets
    [82, 148, 206].forEach((cz) => {
      ctx.fillRect(toX(-72), toY(cz - 5), 105 * scale, 10 * scale);
    });
    // Eastern Avenue
    ctx.fillRect(toX(-105), toY(244), 160 * scale, 13 * scale);

    // Parliament Streetcar line highlight
    ctx.strokeStyle = "rgba(180, 195, 210, 0.35)";
    ctx.lineWidth = 1;
    ctx.beginPath();
    ctx.moveTo(toX(-20), toY(0));
    ctx.lineTo(toX(-20), toY(250));
    ctx.stroke();

    // Golden GTA GPS route line during Act 3
    if (act === 3 && waypoint) {
      ctx.strokeStyle = "#f7c552";
      ctx.lineWidth = 3;
      ctx.beginPath();
      ctx.moveTo(toX(playerPos.x), toY(playerPos.z));
      if (Math.abs(playerPos.x - (-20)) > 8) {
        ctx.lineTo(toX(-20), toY(playerPos.z));
      }
      ctx.lineTo(toX(waypoint.x), toY(waypoint.z));
      ctx.stroke();
    }

    // Neighborhood & Street Labels
    ctx.fillStyle = "rgba(225, 215, 190, 0.72)";
    ctx.font = "bold 8px sans-serif";
    ctx.textAlign = "center";
    ctx.fillText("BLOOR VIADUCT", toX(68), toY(-10));
    ctx.fillText("ROSEDALE", toX(-48), toY(-58));
    ctx.fillText("CABBAGETOWN", toX(-46), toY(115));
    ctx.fillText("PARLIAMENT ST", toX(-20), toY(64));
    ctx.fillText("EASTERN AVE", toX(-20), toY(240));

    // Vehicles as tiny warm dots
    ctx.fillStyle = "rgba(255, 214, 130, 0.65)";
    for (const v of vehicles) {
      const vx = toX(v.mesh.position.x);
      const vy = toY(v.mesh.position.z);
      if (vx >= 0 && vx <= w && vy >= 0 && vy <= h) {
        ctx.fillRect(vx - 1.5, vy - 1.5, 3, 3);
      }
    }

    // Companion Nun dot
    if (nunPos) {
      ctx.fillStyle = "#e8f0fa";
      ctx.beginPath();
      ctx.arc(toX(nunPos.x), toY(nunPos.z), 3.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Golden pulsing mission waypoint
    if (waypoint) {
      let wx = toX(waypoint.x);
      let wy = toY(waypoint.z);
      // Clamp waypoint to radar edge so player always knows direction!
      const margin = 10;
      wx = Math.max(margin, Math.min(w - margin, wx));
      wy = Math.max(margin, Math.min(h - margin, wy));
      const pulse = 4.5 + Math.sin(t * 6) * 2;
      ctx.fillStyle = "rgba(247, 197, 82, 0.35)";
      ctx.beginPath();
      ctx.arc(wx, wy, pulse + 3, 0, Math.PI * 2);
      ctx.fill();
      ctx.fillStyle = "#f7c552";
      ctx.beginPath();
      ctx.arc(wx, wy, 4.2, 0, Math.PI * 2);
      ctx.fill();
    }

    // Player directional triangle (center)
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(-playerYaw + Math.PI);
    ctx.fillStyle = "#ffffff";
    ctx.strokeStyle = "#111";
    ctx.lineWidth = 1.4;
    ctx.beginPath();
    ctx.moveTo(0, -6.5);
    ctx.lineTo(4.8, 5.5);
    ctx.lineTo(0, 3);
    ctx.lineTo(-4.8, 5.5);
    ctx.closePath();
    ctx.fill();
    ctx.stroke();
    ctx.restore();

    // North Compass Badge
    ctx.fillStyle = "rgba(10, 12, 16, 0.85)";
    ctx.beginPath();
    ctx.arc(w - 13, 13, 8, 0, Math.PI * 2);
    ctx.fill();
    ctx.fillStyle = "#f7c552";
    ctx.font = "bold 9px sans-serif";
    ctx.textAlign = "center";
    ctx.textBaseline = "middle";
    ctx.fillText("N", w - 13, 13.5);
  }
}
