"""Génère img/plan-l.svg et img/plan-r.svg : un plan de ville gravé, purement décoratif,
pour les marges de la page (aucune information, aucun texte)."""
import math, random, sys

def plan(seed, cx, cy):
    rnd = random.Random(seed)
    W, H = 500, 1000
    out = [f'<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 {W} {H}" width="{W}" height="{H}">',
           '<defs>',
           # hachures fines (îlots gravés), pointillés (parcs)
           '<pattern id="h" width="5" height="5" patternUnits="userSpaceOnUse" patternTransform="rotate(45)"><line x1="0" y1="0" x2="0" y2="5" stroke="#5B5448" stroke-width=".55"/></pattern>',
           '<pattern id="p" width="7" height="7" patternUnits="userSpaceOnUse"><circle cx="2" cy="2" r=".9" fill="#5B5448"/><circle cx="5.5" cy="5.5" r=".7" fill="#5B5448"/></pattern>',
           '</defs>',
           '<g fill="none" stroke="#5B5448" stroke-width=".7" stroke-linejoin="round">']
    radii = [70, 140, 215, 300, 390, 490, 600, 720]
    pt = lambda r, a: (cx + r * math.cos(a), cy + r * math.sin(a))
    for k in range(len(radii) - 1):
        r0, r1 = radii[k], radii[k + 1]
        n = 6 + 4 * k                                 # plus d'îlots quand on s'éloigne du centre
        a = rnd.random() * 2 * math.pi / n
        step = 2 * math.pi / n
        for i in range(n):
            a0 = a + i * step; a1 = a0 + step * (0.75 + 0.25 * rnd.random())
            g = 5 + (k > 2) * 2                       # largeur des rues
            ri, ro = r0 + g, r1 - g
            b0, b1 = a0 + g / ri, a1 - g / ri
            if b1 <= b0: continue
            x0, y0 = pt(ro, b0); x1, y1 = pt(ro, b1); x2, y2 = pt(ri, b1); x3, y3 = pt(ri, b0)
            big = 1 if b1 - b0 > math.pi else 0
            d = (f'M{x0:.1f} {y0:.1f}A{ro} {ro} 0 {big} 1 {x1:.1f} {y1:.1f}'
                 f'L{x2:.1f} {y2:.1f}A{ri} {ri} 0 {big} 0 {x3:.1f} {y3:.1f}Z')
            u = rnd.random()
            fill = 'url(#p)' if u < .12 else 'url(#h)' if u < .55 else 'none'
            out.append(f'<path d="{d}" fill="{fill}"/>')
            if fill == 'none':                        # îlot découpé en parcelles
                m = rnd.randint(2, 4)
                for j in range(1, m):
                    t = b0 + (b1 - b0) * j / m
                    (xa, ya), (xb, yb) = pt(ri, t), pt(ro, t)
                    out.append(f'<path d="M{xa:.1f} {ya:.1f}L{xb:.1f} {yb:.1f}" stroke-width=".45"/>')
                rm = (ri + ro) / 2
                out.append(f'<path d="M{pt(rm,b0)[0]:.1f} {pt(rm,b0)[1]:.1f}A{rm} {rm} 0 {big} 1 {pt(rm,b1)[0]:.1f} {pt(rm,b1)[1]:.1f}" stroke-width=".45"/>')
    # boulevards : doubles traits sur deux anneaux
    for r in (radii[2], radii[5]):
        out.append(f'<circle cx="{cx}" cy="{cy}" r="{r - 2.5}" stroke-width=".4"/><circle cx="{cx}" cy="{cy}" r="{r + 2.5}" stroke-width=".4"/>')
    # une rivière qui traverse le plan, avec ses berges hachurées
    pts = [(rnd.uniform(60, 160), -20)]
    for y in range(120, H + 140, 140):
        pts.append((pts[-1][0] + rnd.uniform(-70, 70), y))
    path = f'M{pts[0][0]:.0f} {pts[0][1]}' + ''.join(f'S{(p[0]+q[0])/2:.0f} {(p[1]+q[1])/2:.0f} {q[0]:.0f} {q[1]}' for p, q in zip(pts, pts[1:]))
    out.append(f'<path d="{path}" stroke="#5B5448" stroke-width="31"/><path d="{path}" stroke="#F3EEE4" stroke-width="29.4"/>')   # berges
    out.append(f'<path d="{path}" stroke="#5B5448" stroke-width="16"/><path d="{path}" stroke="#F3EEE4" stroke-width="15.3"/>')  # eau gravée
    out.append(f'<path d="{path}" stroke="#5B5448" stroke-width=".35" stroke-dasharray="6 5"/>')
    out.append('</g></svg>')
    return '\n'.join(out)

dst = sys.argv[1]
open(f'{dst}/plan-l.svg', 'w').write(plan(3, 520, 430))
open(f'{dst}/plan-r.svg', 'w').write(plan(11, -20, 610))
print('ok')
