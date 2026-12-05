# Maakt qr_jopie.pdf: twee QR-kaartjes (A4) naar de telefoonpagina met de vaste koppelcode uit index.html (CONFIG.linkKey).
from reportlab.lib.pagesizes import A4
from reportlab.pdfgen import canvas
from reportlab.graphics.barcode.qr import QrCodeWidget
from reportlab.graphics.shapes import Drawing
from reportlab.graphics import renderPDF
from reportlab.lib.colors import HexColor, white
URL = 'https://quintentorre-png.github.io/sint-controller/?k=jopie-gzw42'
W, H = A4
c = canvas.Canvas('qr_jopie.pdf', pagesize=A4); c.setTitle('Zet mij aan! - QR voor Jopie')
def kaart(y0):
    ch = H / 2
    c.setFillColor(HexColor('#0e1430')); c.roundRect(30, y0 + 25, W - 60, ch - 50, 18, fill=1, stroke=0)
    c.setStrokeColor(HexColor('#f3d27a')); c.setLineWidth(2); c.roundRect(38, y0 + 33, W - 76, ch - 66, 14, fill=0, stroke=1)
    c.setFillColor(HexColor('#fff6dc')); c.setFont('Times-Bold', 40); c.drawCentredString(W / 2, y0 + ch - 92, 'Zet mij aan!')
    c.setFont('Times-Italic', 15); c.setFillColor(HexColor('#f3d27a')); c.drawCentredString(W / 2, y0 + ch - 116, 'Lieve Jopie, scan mij met je telefoon')
    s = 200; qx = (W - s) / 2; qy = y0 + 72
    c.setFillColor(white); c.roundRect(qx - 12, qy - 12, s + 24, s + 24, 10, fill=1, stroke=0)
    w = QrCodeWidget(URL); w.barLevel = 'M'; b = w.getBounds(); bw, bh = b[2] - b[0], b[3] - b[1]
    d = Drawing(s, s, transform=[s / bw, 0, 0, s / bh, 0, 0]); d.add(w); renderPDF.draw(d, c, qx, qy)
    c.setFillColor(HexColor('#fff6dc')); c.setFont('Times-Roman', 12); c.drawCentredString(W / 2, y0 + 44, '...en tik op Start. Kijk dan naar de tv!')
kaart(H / 2); kaart(0)
c.setDash(4, 4); c.setStrokeColor(HexColor('#888888')); c.setLineWidth(.6); c.line(15, H / 2, W - 15, H / 2)
c.setFont('Helvetica', 7); c.setFillColor(HexColor('#888888')); c.drawString(20, H / 2 + 4, 'knippen - het tweede kaartje is reserve')
c.save(); print('qr_jopie.pdf gemaakt')
