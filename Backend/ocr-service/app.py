from flask import Flask, request, jsonify
from services.ocr_processor import extract_text_from_file
import os

app = Flask(__name__)
UPLOAD_FOLDER = 'uploads'
os.makedirs(UPLOAD_FOLDER, exist_ok=True)

@app.route('/ocr', methods=['POST'])
def ocr_endpoint():
    if 'file' not in request.files:
        return jsonify({'error': 'No file'}), 400
    file = request.files['file']
    filepath = os.path.join(UPLOAD_FOLDER, file.filename)
    file.save(filepath)
    extracted = extract_text_from_file(filepath)
    os.remove(filepath)
    return jsonify({'text': extracted})

if __name__ == '__main__':
    app.run(port=5001)