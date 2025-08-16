import os
import tempfile
from pathlib import Path
from flask import Flask, request, jsonify, send_file
from flask_cors import CORS

# Import the conversion modules
import sys
sys.path.append(os.path.dirname(os.path.abspath(__file__)))
from convertOsim2Gltf import convertOsim2Gltf

app = Flask(__name__)
CORS(app)

# Configuration
class Config:
    # Use environment variable or fallback to relative path
    GEOMETRY_PATH = os.environ.get('OPENSIM_GEOMETRY_PATH', 
                                   os.path.join(os.path.dirname(__file__), 'Geometry'))
    MAX_FILE_SIZE = 100 * 1024 * 1024  # 100MB
    ALLOWED_EXTENSIONS = {'.osim', '.mot', '.sto'}

config = Config()

def allowed_file(filename):
    """Check if file extension is allowed"""
    return Path(filename).suffix.lower() in config.ALLOWED_EXTENSIONS

@app.route('/api/health', methods=['GET'])
def health_check():
    """Health check endpoint"""
    return jsonify({'status': 'healthy', 'geometry_path': config.GEOMETRY_PATH})

@app.route('/api/convert-osim-to-gltf', methods=['POST'])
def convert_model():
    """Convert OpenSim model to GLTF format"""
    try:
        # Validate request
        if 'osim_file' not in request.files:
            return jsonify({'error': 'No OpenSim file provided'}), 400
        
        osim_file = request.files['osim_file']
        
        if osim_file.filename == '':
            return jsonify({'error': 'No file selected'}), 400
        
        if not allowed_file(osim_file.filename):
            return jsonify({'error': 'Invalid file type. Allowed: .osim, .mot, .sto'}), 400
        
        # Check file size
        osim_file.seek(0, os.SEEK_END)
        file_length = osim_file.tell()
        if file_length > config.MAX_FILE_SIZE:
            return jsonify({'error': f'File too large. Maximum size: {config.MAX_FILE_SIZE/1024/1024}MB'}), 400
        osim_file.seek(0)
        
        # Create temporary directory for processing
        with tempfile.TemporaryDirectory() as temp_dir:
            # Save uploaded files
            osim_path = os.path.join(temp_dir, osim_file.filename)
            osim_file.save(osim_path)
            
            motion_paths = []
            
            # Handle optional motion file
            if 'motion_file' in request.files:
                motion_file = request.files['motion_file']
                if motion_file and motion_file.filename and allowed_file(motion_file.filename):
                    motion_path = os.path.join(temp_dir, motion_file.filename)
                    motion_file.save(motion_path)
                    motion_paths.append(motion_path)
            
            # Handle multiple motion files if provided
            for key in request.files:
                if key.startswith('motion_file_'):
                    motion_file = request.files[key]
                    if motion_file and motion_file.filename and allowed_file(motion_file.filename):
                        motion_path = os.path.join(temp_dir, motion_file.filename)
                        motion_file.save(motion_path)
                        motion_paths.append(motion_path)
            
            # Set output path
            output_file = os.path.join(temp_dir, 'model.gltf')
            
            # Ensure geometry path exists
            if not os.path.exists(config.GEOMETRY_PATH):
                os.makedirs(config.GEOMETRY_PATH, exist_ok=True)
                print(f"Created geometry directory: {config.GEOMETRY_PATH}")
            
            # Perform conversion
            print(f"Converting: {osim_path}")
            print(f"Motion files: {motion_paths}")
            print(f"Geometry path: {config.GEOMETRY_PATH}")
            
            convertOsim2Gltf(
                osimModelFilePath=osim_path,
                geometrySearchPath=config.GEOMETRY_PATH,
                motionPaths=motion_paths,
                outputfile=output_file
            )
            
            # Check if conversion was successful
            if not os.path.exists(output_file):
                return jsonify({'error': 'Conversion failed - no output file generated'}), 500
            
            # Send the converted file
            return send_file(
                output_file, 
                as_attachment=True,
                download_name='model.gltf',
                mimetype='model/gltf+json'
            )
        
    except FileNotFoundError as e:
        return jsonify({'error': f'File not found: {str(e)}'}), 404
    except ImportError as e:
        return jsonify({'error': f'Missing dependency: {str(e)}'}), 500
    except Exception as e:
        print(f"Conversion error: {str(e)}")
        return jsonify({'error': f'Conversion failed: {str(e)}'}), 500

@app.route('/api/process-emg', methods=['POST'])
def process_emg_data():
    """Process EMG data endpoint (placeholder)"""
    try:
        # This would integrate with your EMG processing pipeline
        data = request.get_json()
        
        # Placeholder processing
        result = {
            'status': 'processed',
            'message': 'EMG data processing endpoint - implementation pending'
        }
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

@app.route('/api/analyze-gait', methods=['POST'])
def analyze_gait():
    """Gait analysis endpoint (placeholder)"""
    try:
        # This would integrate with your gait analysis pipeline
        data = request.get_json()
        
        # Placeholder processing
        result = {
            'status': 'analyzed',
            'message': 'Gait analysis endpoint - implementation pending'
        }
        
        return jsonify(result)
    
    except Exception as e:
        return jsonify({'error': str(e)}), 500

if __name__ == '__main__':
    # Development server configuration
    port = int(os.environ.get('PORT', 5000))
    debug = os.environ.get('FLASK_ENV') == 'development'
    
    print(f"Starting Flask server on port {port}")
    print(f"Geometry path: {config.GEOMETRY_PATH}")
    print(f"Debug mode: {debug}")
    
    app.run(
        host='0.0.0.0',
        port=port,
        debug=debug
    )