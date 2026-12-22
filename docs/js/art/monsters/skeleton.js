import {
  INK, DEEP_SHADOW, bakePart, disposeParts, drawPart, withBone,
  gradV, gradL, inkShape, drawInkHatch, drawRimStroke, drawGlowEye, attackCurve
} from "../artKit.js?v=14";

export function createRig() {
  const parts = {};

  // Рваный сине-грифельный плащ-табард стража за спиной
  parts.cloak = bakePart(96, 114, 48, 18, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-24, -8);
      c.bezierCurveTo(-36, 22, -44, 58, -38, 86);
      c.lineTo(-22, 74); c.lineTo(-8, 90); c.lineTo(10, 76); c.lineTo(28, 88); c.lineTo(40, 74);
      c.bezierCurveTo(40, 44, 34, 14, 24, -8);
      c.closePath();
    }, gradV(ctx, -8, 90, [[0, "#2b3e52"], [0.55, "#172330"], [1, "#0b1118"]]), INK, 2.8);
    drawInkHatch(ctx, [
      [-26, 14, -30, 62], [-10, 20, -14, 68], [8, 18, 12, 66], [24, 16, 28, 58]
    ], "rgba(6, 4, 10, 0.74)", 1.35);
    // Выцветшая латунная кайма по краю лохмотьев
    drawRimStroke(ctx, (c) => {
      c.moveTo(-36, 82); c.lineTo(-22, 71); c.lineTo(-8, 86); c.lineTo(10, 73);
    }, "rgba(148, 163, 184, 0.42)", 1.5);
  });

  // Таз, костяные бёдра и побитые железные поножи
  parts.legs = bakePart(90, 74, 45, 14, (ctx) => {
    // Тазовая кость
    inkShape(ctx, (c) => {
      c.moveTo(-20, -6); c.quadraticCurveTo(0, -11, 20, -6);
      c.lineTo(16, 10); c.lineTo(4, 14); c.lineTo(0, 7); c.lineTo(-4, 14); c.lineTo(-16, 10);
      c.closePath();
    }, gradV(ctx, -10, 14, [[0, "#ddd2b8"], [1, "#7d715c"]]), INK, 2.4);

    // Левая нога (бедренная кость + поножа)
    inkShape(ctx, (c) => {
      c.moveTo(-16, 8); c.lineTo(-8, 8); c.lineTo(-12, 30); c.lineTo(-20, 28); c.closePath();
    }, "#cbc0a4", INK, 2.2);
    inkShape(ctx, (c) => {
      c.moveTo(-22, 26); c.lineTo(-8, 28); c.lineTo(-11, 52); c.lineTo(-28, 56); c.lineTo(-26, 46); c.closePath();
    }, gradL(ctx, -28, 26, -8, 56, [[0, "#7a8999"], [0.55, "#3b4754"], [1, "#182028"]]), INK, 2.5);

    // Правая нога (бедренная кость + поножа)
    inkShape(ctx, (c) => {
      c.moveTo(8, 8); c.lineTo(16, 8); c.lineTo(22, 28); c.lineTo(14, 30); c.closePath();
    }, "#b5aa8e", INK, 2.2);
    inkShape(ctx, (c) => {
      c.moveTo(12, 28); c.lineTo(25, 26); c.lineTo(29, 54); c.lineTo(12, 56); c.lineTo(14, 46); c.closePath();
    }, gradL(ctx, 12, 26, 29, 56, [[0, "#6d7b8a"], [0.55, "#333d48"], [1, "#141a21"]]), INK, 2.5);

    // Зазубрины и наколенники
    inkShape(ctx, (c) => { c.ellipse(-15, 28, 6.5, 5.2, -0.1, 0, Math.PI * 2); }, "#8fa0b2", INK, 2.0);
    inkShape(ctx, (c) => { c.ellipse(18, 28, 6.5, 5.2, 0.1, 0, Math.PI * 2); }, "#7d8c9c", INK, 2.0);
    drawInkHatch(ctx, [[-21, 36, -12, 38], [-22, 43, -13, 45], [15, 36, 24, 38], [16, 43, 25, 45]], "rgba(8,5,11,0.68)", 1.2);
  });

  // Грудная клетка: тёмная полость, 4 пары рёбер, позвоночник, ржавые наплечники
  parts.ribcage = bakePart(96, 84, 48, 52, (ctx) => {
    // Позвоночник и чёрная пустота внутри груди
    inkShape(ctx, (c) => {
      c.moveTo(-22, -32); c.quadraticCurveTo(0, -40, 22, -32);
      c.bezierCurveTo(26, -12, 20, 12, 12, 22);
      c.lineTo(-12, 22);
      c.bezierCurveTo(-20, 12, -26, -12, -22, -32);
      c.closePath();
    }, "#07050c", INK, 2.6);

    // Позвонки по центру
    for (let vy = -26; vy <= 18; vy += 9) {
      inkShape(ctx, (c) => {
        c.roundRect(-5, vy, 10, 7, 2);
      }, gradV(ctx, vy, vy + 7, [[0, "#cfc3a8"], [1, "#6f6450"]]), INK, 1.7);
    }

    // 4 пары изогнутых костяных рёбер (объёмный градиент кости + тушь)
    const ribY = [-25, -15, -5, 5];
    const ribW = [24, 23, 20, 15];
    ribY.forEach((ry, idx) => {
      const rw = ribW[idx];
      // Левое ребро
      inkShape(ctx, (c) => {
        c.moveTo(-3, ry - 3);
        c.quadraticCurveTo(-rw, ry - 5, -rw - 2, ry + 3);
        c.quadraticCurveTo(-rw + 4, ry + 8, -3, ry + 4);
        c.closePath();
      }, gradL(ctx, -rw - 2, ry, -2, ry, [[0, "#ede3cb"], [0.55, "#b8ab8e"], [1, "#5c5240"]]), INK, 2.0);
      // Правое ребро
      inkShape(ctx, (c) => {
        c.moveTo(3, ry - 3);
        c.quadraticCurveTo(rw, ry - 5, rw + 2, ry + 3);
        c.quadraticCurveTo(rw - 4, ry + 8, 3, ry + 4);
        c.closePath();
      }, gradL(ctx, 2, ry, rw + 2, ry, [[0, "#5c5240"], [0.45, "#a6997d"], [1, "#dcd1b6"]]), INK, 2.0);
    });

    // Грудина и ключицы
    inkShape(ctx, (c) => {
      c.moveTo(-26, -32); c.quadraticCurveTo(0, -24, 26, -32);
      c.lineTo(24, -26); c.quadraticCurveTo(0, -18, -24, -26); c.closePath();
    }, "#e6dcc4", INK, 2.1);

    // Побитые железные наплечники с заклёпками
    inkShape(ctx, (c) => {
      c.moveTo(-38, -16); c.bezierCurveTo(-42, -32, -26, -40, -12, -34);
      c.lineTo(-14, -20); c.quadraticCurveTo(-28, -12, -38, -16); c.closePath();
    }, gradV(ctx, -38, -14, [[0, "#94a3b8"], [0.55, "#475569"], [1, "#1e293b"]]), INK, 2.6);
    inkShape(ctx, (c) => {
      c.moveTo(38, -16); c.bezierCurveTo(42, -32, 26, -40, 12, -34);
      c.lineTo(14, -20); c.quadraticCurveTo(28, -12, 38, -16); c.closePath();
    }, gradV(ctx, -38, -14, [[0, "#7c8b9e"], [0.55, "#3b4757"], [1, "#161e2b"]]), INK, 2.6);

    // Кожаный пояс с пряжкой поверх нижних позвонков
    inkShape(ctx, (c) => { c.roundRect(-16, 13, 32, 10, 2); }, "#3d261a", INK, 2.1);
    inkShape(ctx, (c) => { c.roundRect(-5, 12, 10, 12, 2); }, "#94a3b8", INK, 1.7);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-36, -24); c.quadraticCurveTo(-28, -36, -15, -33);
    }, "rgba(186, 230, 253, 0.52)", 1.5);
  });

  // Левая рука с треснувшим железным каплевидным щитом катакомб
  parts.shieldArm = bakePart(68, 92, 22, 42, (ctx) => {
    // Щит с выщерблинами от мечей
    inkShape(ctx, (c) => {
      c.moveTo(-10, -32);
      c.quadraticCurveTo(14, -38, 36, -28);
      c.bezierCurveTo(40, 0, 32, 26, 14, 42);
      c.bezierCurveTo(-4, 28, -12, 2, -10, -32);
      c.closePath();
    }, gradL(ctx, -10, -30, 38, 40, [[0, "#8fa0b3"], [0.45, "#475569"], [0.85, "#1e293b"], [1, "#0f172a"]]), INK, 3.0);

    // Внутренняя тёмно-синяя эмаль щита + потёртый герб
    inkShape(ctx, (c) => {
      c.moveTo(-4, -25); c.quadraticCurveTo(14, -30, 30, -22);
      c.bezierCurveTo(32, 0, 26, 20, 14, 33);
      c.bezierCurveTo(1, 22, -5, 2, -4, -25); c.closePath();
    }, gradV(ctx, -28, 33, [[0, "#243b55"], [1, "#0f172a"]]), INK, 1.9);

    // Выцветший крест/меч на щите + зарубки
    ctx.strokeStyle = "#cbd5e1"; ctx.lineWidth = 3.0;
    ctx.beginPath(); ctx.moveTo(13, -18); ctx.lineTo(13, 20); ctx.moveTo(2, -4); ctx.lineTo(24, -4); ctx.stroke();
    // Диагональный скол от топора
    ctx.strokeStyle = INK; ctx.lineWidth = 2.2;
    ctx.beginPath(); ctx.moveTo(-6, -8); ctx.lineTo(12, 2); ctx.lineTo(7, 8); ctx.stroke();

    drawInkHatch(ctx, [[18, 8, 28, 14], [14, 18, 24, 23], [-2, 10, 8, 16]], "rgba(6,4,10,0.68)", 1.25);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-8, -28); c.bezierCurveTo(-9, 0, -2, 22, 12, 38);
    }, "rgba(186, 230, 253, 0.55)", 1.7);
  });

  // Правая костяная рука с ржавой алебардой-копьём!
  parts.spearArm = bakePart(114, 144, 72, 92, (ctx) => {
    // Плечевая и локтевая кости
    inkShape(ctx, (c) => {
      c.moveTo(8, -4); c.lineTo(-10, 8); c.lineTo(-16, 2); c.lineTo(2, -10); c.closePath();
      c.moveTo(-12, 8); c.lineTo(-30, 2); c.lineTo(-28, -5); c.lineTo(-10, 1); c.closePath();
    }, "#d9ceb2", INK, 2.2);

    // Длинное старое древко алебарды
    inkShape(ctx, (c) => {
      c.moveTo(-26, 40); c.lineTo(-20, 40); c.lineTo(-28, -58); c.lineTo(-34, -58); c.closePath();
    }, gradL(ctx, -34, 0, -20, 0, [[0, "#6e4e35"], [1, "#26180f"]]), INK, 2.2);

    // Рваный вымпел на древке
    inkShape(ctx, (c) => {
      c.moveTo(-27, -34); c.quadraticCurveTo(-8, -30, 6, -38);
      c.lineTo(-2, -24); c.lineTo(8, -16); c.quadraticCurveTo(-10, -14, -26, -20); c.closePath();
    }, gradV(ctx, -38, -16, [[0, "#3b82f6"], [1, "#172554"]]), INK, 1.9);

    // Стальное зазубренное остриё + боковой топор алебарды
    inkShape(ctx, (c) => {
      c.moveTo(-31, -86); // остриё копья
      c.lineTo(-22, -56);
      c.lineTo(-14, -50); // крюк сзади
      c.lineTo(-25, -44);
      c.lineTo(-36, -40);
      // Топорный клинок слева с щербиной
      c.quadraticCurveTo(-56, -42, -62, -56);
      c.lineTo(-52, -58); c.lineTo(-58, -66);
      c.quadraticCurveTo(-46, -72, -36, -64);
      c.closePath();
    }, gradL(ctx, -62, -84, -14, -42, [[0, "#e2e8f0"], [0.45, "#64748b"], [1, "#1e293b"]]), INK, 2.6);

    drawRimStroke(ctx, (c) => {
      c.moveTo(-31, -84); c.lineTo(-36, -64);
      c.moveTo(-58, -64); c.quadraticCurveTo(-56, -46, -38, -42);
    }, "rgba(224, 242, 254, 0.78)", 1.6);

    // Костяная кисть, сжимающая древко
    inkShape(ctx, (c) => { c.ellipse(-28, -2, 8.5, 7.5, -0.1, 0, Math.PI * 2); }, "#e5dac0", INK, 2.2);
  });

  // Верхняя часть черепа в помятом железном шлеме-шапели!
  parts.skullUpper = bakePart(88, 86, 44, 52, (ctx) => {
    // Череп
    inkShape(ctx, (c) => {
      c.moveTo(-22, -4);
      c.bezierCurveTo(-24, -26, -12, -36, 2, -36);
      c.bezierCurveTo(18, -36, 26, -24, 24, -4);
      c.lineTo(18, 12); c.lineTo(10, 16); c.lineTo(-12, 16); c.lineTo(-20, 10);
      c.closePath();
    }, gradL(ctx, -24, -34, 24, 16, [[0, "#f2ead5"], [0.5, "#c4b698"], [1, "#5c5240"]]), INK, 2.8);

    // Глубокие чёрные глазницы и носовая полость
    inkShape(ctx, (c) => {
      c.moveTo(-16, -8); c.quadraticCurveTo(-8, -16, -2, -8); c.quadraticCurveTo(-8, 2, -16, -2); c.closePath();
      c.moveTo(4, -8); c.quadraticCurveTo(11, -16, 17, -8); c.quadraticCurveTo(12, 2, 4, -2); c.closePath();
      c.moveTo(-1, 0); c.lineTo(3, 8); c.lineTo(-4, 8); c.closePath();
    }, "#06040a", null);

    // Верхние зубы черепа
    ctx.strokeStyle = INK; ctx.lineWidth = 1.6;
    [-9, -4, 1, 6, 11].forEach((tx) => {
      ctx.beginPath(); ctx.moveTo(tx, 11); ctx.lineTo(tx, 17); ctx.stroke();
    });

    // Трещина через скулу
    ctx.strokeStyle = INK; ctx.lineWidth = 1.5;
    ctx.beginPath(); ctx.moveTo(14, -14); ctx.lineTo(19, -4); ctx.lineTo(15, 4); ctx.stroke();

    // Побитый железный шлем-капеллина с широкими полями (надвинут на глаза!)
    inkShape(ctx, (c) => {
      c.moveTo(-36, -14);
      c.quadraticCurveTo(-26, -22, -22, -32);
      c.bezierCurveTo(-14, -48, 14, -48, 24, -32);
      c.quadraticCurveTo(30, -22, 38, -14);
      c.quadraticCurveTo(0, -6, -36, -14);
      c.closePath();
    }, gradL(ctx, -36, -46, 38, -10, [[0, "#94a3b8"], [0.45, "#475569"], [0.85, "#1e293b"], [1, "#0f172a"]]), INK, 2.8);

    // Зазубрина-рассечение на куполе шлема
    inkShape(ctx, (c) => {
      c.moveTo(-6, -45); c.lineTo(1, -34); c.lineTo(5, -44); c.closePath();
    }, "#07050b", null);

    drawInkHatch(ctx, [[10, -38, 20, -26], [16, -30, 26, -20], [-22, -24, -12, -18]], "rgba(8,5,11,0.68)", 1.3);
    drawRimStroke(ctx, (c) => {
      c.moveTo(-33, -15); c.quadraticCurveTo(-20, -26, -16, -38);
    }, "rgba(186, 230, 253, 0.65)", 1.6);
  });

  // Подвижная нижняя костяная челюсть
  parts.jaw = bakePart(46, 28, 23, 8, (ctx) => {
    inkShape(ctx, (c) => {
      c.moveTo(-15, -2); c.lineTo(15, -2); c.lineTo(12, 12);
      c.quadraticCurveTo(0, 17, -12, 12); c.closePath();
    }, gradV(ctx, -2, 16, [[0, "#d8cdb2"], [1, "#6e634f"]]), INK, 2.3);
    ctx.strokeStyle = INK; ctx.lineWidth = 1.4;
    [-8, -3, 2, 7].forEach((tx) => {
      ctx.beginPath(); ctx.moveTo(tx, -2); ctx.lineTo(tx, 5); ctx.stroke();
    });
  });

  return {
    shadowRx: 48,
    shadowRy: 11,
    auraY: -68,

    draw(ctx, state) {
      const { t, hitFlash, knockback, lunge, death } = state;
      const { windup, strike } = attackCurve(lunge);

      const breath = Math.sin(t * 2.6);
      const rattle = Math.sin(t * 10.5) * Math.max(0, Math.sin(t * 1.4));
      const recoil = Math.min(1, knockback / 16);

      const sx = -strike * 26 + windup * 11 + recoil * 14;
      const sy = -54 + breath * 2.0 - windup * 4 + death * 42;
      const sRot = -strike * 0.18 + windup * 0.15 + recoil * 0.24 + death * 0.85;

      // 1. Ноги-поножи на камнях
      withBone(ctx, sx * 0.45, -52 + death * 24, death * 0.35, 1, 1 - breath * 0.015, () => {
        drawPart(ctx, parts.legs, hitFlash);
      });

      // 2. Корпус скелета
      withBone(ctx, sx, sy, sRot, 1, 1, () => {
        // Рваный плащ
        withBone(ctx, 2, -26, Math.sin(t * 2.2) * 0.06 + strike * 0.18, 1, 1, () => {
          drawPart(ctx, parts.cloak, hitFlash);
        });

        // Грудная клетка
        drawPart(ctx, parts.ribcage, hitFlash);

        // Левая рука со щитом
        withBone(ctx, 24, -14, -0.05 + breath * 0.05 - recoil * 0.22 + strike * 0.16, 1, 1, () => {
          drawPart(ctx, parts.shieldArm, hitFlash);
        });

        // Череп + клацающая челюсть
        const headRot = -0.04 + Math.sin(t * 2.6 - 0.7) * 0.05 - windup * 0.18 + strike * 0.14 + recoil * 0.3;
        withBone(ctx, -2, -46, headRot, 1, 1, () => {
          const jawDrop = 12 + Math.max(0, rattle) * 3.5 + strike * 9 + recoil * 7;
          withBone(ctx, 0, jawDrop, strike * 0.14 - rattle * 0.08, 1, 1, () => {
            drawPart(ctx, parts.jaw, hitFlash);
          });
          drawPart(ctx, parts.skullUpper, hitFlash);

          if (death < 0.7) {
            const ea = Math.max(0, 1 - death * 1.4);
            const ec = strike > 0.15 ? "#7dd3fc" : "#38bdf8";
            drawGlowEye(ctx, -9, -6, 3.0 + strike * 0.8, ec, "#ffffff", ea);
            drawGlowEye(ctx, 10, -6, 2.8 + strike * 0.8, ec, "#ffffff", ea);
          }
        });

        // Правая боевая рука с алебардой (резкий рубяще-колющий выпад!)
        const armRot = 0.08 + breath * 0.06 + windup * 1.1 - strike * 1.55 + recoil * 0.35;
        withBone(ctx, -24, -22, armRot, 1, 1, () => {
          drawPart(ctx, parts.spearArm, hitFlash);
        });
      });

      // Холодный стальной росчерк алебарды
      if (strike > 0.22) {
        ctx.save();
        ctx.globalAlpha = (strike - 0.22) * 1.15;
        ctx.strokeStyle = "#e0f2fe";
        ctx.lineWidth = 6.2 * strike;
        ctx.lineCap = "round";
        ctx.beginPath();
        ctx.arc(sx - 42, sy - 14, 54, Math.PI * 0.62, Math.PI * 1.38);
        ctx.stroke();
        ctx.restore();
      }
    },

    dispose() {
      disposeParts(parts);
    }
  };
}
