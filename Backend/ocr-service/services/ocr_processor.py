import pytesseract
from PIL import Image
import cv2
import fitz  # PyMuPDF for PDFs

def extract_text_from_file(filepath):
    if filepath.lower().endswith('.pdf'):
        doc = fitz.open(filepath)
        text = ''
        for page in doc:
            text += page.get_text()
        return text
    else:
        img = cv2.imread(filepath)
        gray = cv2.cvtColor(img, cv2.COLOR_BGR2GRAY)
        thresh = cv2.threshold(gray, 0, 255, cv2.THRESH_BINARY + cv2.THRESH_OTSU)[1]
        text = pytesseract.image_to_string(thresh)
        return text