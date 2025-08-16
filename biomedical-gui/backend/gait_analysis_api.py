"""
Gait Analysis API Backend
處理SCONE和OpenGym的步態分析數據
"""

from flask import Flask, request, jsonify, send_file
from flask_cors import CORS
import os
import json
import numpy as np
import pandas as pd
import scipy.io as sio
from scipy import signal
from pathlib import Path
import tempfile
import logging

app = Flask(__name__)
CORS(app)

# 設置日誌
logging.basicConfig(level=logging.INFO)
logger = logging.getLogger(__name__)

class GaitAnalyzer:
    """步態分析核心類"""
    
    def __init__(self):
        self.sampling_rate = 100  # 預設採樣率 100Hz
        
    def detect_gait_events(self, force_data, threshold=0.5):
        """檢測步態事件 (heel strike, toe off)"""
        events = {
            'heel_strikes': [],
            'toe_offs': [],
            'gait_cycles': []
        }
        
        # 檢測heel strike (力量上升邊緣)
        force_filtered = signal.medfilt(force_data, 5)  # 中值濾波
        diff_force = np.diff(force_filtered)
        
        for i in range(1, len(diff_force)-1):
            if (diff_force[i] > threshold and 
                diff_force[i-1] <= threshold and 
                force_filtered[i] > threshold):
                events['heel_strikes'].append(i / self.sampling_rate)
        
        # 檢測toe off (力量下降邊緣)
        for i in range(1, len(diff_force)-1):
            if (diff_force[i] < -threshold and 
                diff_force[i-1] >= -threshold and 
                force_filtered[i] < threshold):
                events['toe_offs'].append(i / self.sampling_rate)
        
        # 計算步態週期
        heel_strikes = events['heel_strikes']
        for i in range(len(heel_strikes) - 1):
            cycle = {
                'id': i + 1,
                'start': heel_strikes[i],
                'end': heel_strikes[i + 1],
                'duration': heel_strikes[i + 1] - heel_strikes[i]
            }
            events['gait_cycles'].append(cycle)
        
        return events
    
    def calculate_gait_parameters(self, events, foot_trajectory=None):
        """計算步態參數"""
        cycles = events['gait_cycles']
        if not cycles:
            return {}
        
        # 基本時間參數
        cycle_durations = [cycle['duration'] for cycle in cycles]
        avg_cycle_duration = np.mean(cycle_durations)
        
        parameters = {
            'cadence': 60 / avg_cycle_duration,  # steps/min
            'cycle_duration': avg_cycle_duration,
            'cycle_variability': np.std(cycle_durations),
            'stance_phase_percentage': 60,  # 預設值
            'swing_phase_percentage': 40,   # 預設值
            'double_support_percentage': 20, # 預設值
        }
        
        # 如果有足部軌跡數據，計算空間參數
        if foot_trajectory is not None:
            parameters.update(self.calculate_spatial_parameters(foot_trajectory, events))
        
        return parameters
    
    def calculate_spatial_parameters(self, foot_trajectory, events):
        """計算空間步態參數"""
        heel_strikes = events['heel_strikes']
        spatial_params = {}
        
        if len(heel_strikes) >= 2:
            # 計算步幅長度
            stride_lengths = []
            for i in range(len(heel_strikes) - 1):
                start_idx = int(heel_strikes[i] * self.sampling_rate)
                end_idx = int(heel_strikes[i+1] * self.sampling_rate)
                
                if end_idx < len(foot_trajectory):
                    stride_length = abs(foot_trajectory[end_idx] - foot_trajectory[start_idx])
                    stride_lengths.append(stride_length)
            
            if stride_lengths:
                spatial_params['stride_length'] = np.mean(stride_lengths)
                spatial_params['stride_length_variability'] = np.std(stride_lengths)
                spatial_params['gait_velocity'] = spatial_params['stride_length'] * (60 / np.mean([cycle['duration'] for cycle in events['gait_cycles']]))
        
        # 預設步寬
        spatial_params['step_width'] = 0.12  # 12cm 預設值
        
        return spatial_params
    
    def analyze_symmetry(self, left_data, right_data):
        """分析雙側步態對稱性"""
        if len(left_data) == 0 or len(right_data) == 0:
            return {'symmetry_index': 0}
        
        # 計算對稱性指數
        left_mean = np.mean(left_data)
        right_mean = np.mean(right_data)
        
        symmetry_index = 100 * (2 * abs(left_mean - right_mean) / (left_mean + right_mean))
        
        return {
            'symmetry_index': min(symmetry_index, 100),
            'left_mean': left_mean,
            'right_mean': right_mean
        }

# 初始化分析器
gait_analyzer = GaitAnalyzer()

@app.route('/api/scone/gait-analysis', methods=['GET'])
def get_scone_gait_data():
    """獲取SCONE仿真的步態分析數據"""
    try:
        # 模擬SCONE數據路徑
        scone_data_path = "simulation/scone_output/"
        
        # 生成模擬SCONE數據
        mock_data = generate_mock_scone_data()
        
        logger.info("SCONE gait data loaded successfully")
        return jsonify({
            'success': True,
            'data': mock_data,
            'source': 'scone',
            'timestamp': pd.Timestamp.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error loading SCONE data: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/opengym/gait-data', methods=['GET'])
def get_opengym_gait_data():
    """獲取OpenGym的步態數據"""
    try:
        # 模擬OpenGym數據
        mock_data = generate_mock_opengym_data()
        
        logger.info("OpenGym gait data loaded successfully")
        return jsonify({
            'success': True,
            'data': mock_data,
            'source': 'opengym',
            'timestamp': pd.Timestamp.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error loading OpenGym data: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/mocap/gait-data', methods=['GET'])
def get_mocap_gait_data():
    """從MOCAP處理結果獲取步態數據"""
    try:
        data_path = request.args.get('path', 'simulation/mocap_EMG_EEG_data/data_1009/path1_01/preprocessing/gait_slicing')
        
        # 檢查路徑是否存在
        if not os.path.exists(data_path):
            # 如果路徑不存在，返回模擬數據
            mock_data = generate_mock_mocap_gait_data()
            return jsonify({
                'success': True,
                'data': mock_data,
                'source': 'mocap_simulation',
                'path': data_path,
                'note': 'Using simulated data as path does not exist'
            })
        
        # 實際載入MOCAP數據的邏輯
        gait_data = load_mocap_gait_data(data_path)
        
        logger.info(f"MOCAP gait data loaded from {data_path}")
        return jsonify({
            'success': True,
            'data': gait_data,
            'source': 'mocap',
            'path': data_path
        })
        
    except Exception as e:
        logger.error(f"Error loading MOCAP gait data: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/gait/process', methods=['POST'])
def process_gait_data():
    """處理上傳的步態數據"""
    try:
        data = request.get_json()
        
        if not data:
            return jsonify({'success': False, 'error': 'No data provided'}), 400
        
        # 提取分析參數
        analysis_params = data.get('parameters', {})
        heel_strike_threshold = analysis_params.get('heel_strike_threshold', 0.5)
        
        # 處理數據
        force_data = data.get('groundReactionForces', {})
        foot_position = data.get('footPosition', {})
        
        results = {}
        
        # 分析左腳數據
        if 'left' in force_data:
            left_events = gait_analyzer.detect_gait_events(
                force_data['left'], 
                threshold=heel_strike_threshold
            )
            left_params = gait_analyzer.calculate_gait_parameters(
                left_events,
                foot_position.get('left')
            )
            results['left'] = {
                'events': left_events,
                'parameters': left_params
            }
        
        # 分析右腳數據
        if 'right' in force_data:
            right_events = gait_analyzer.detect_gait_events(
                force_data['right'], 
                threshold=heel_strike_threshold
            )
            right_params = gait_analyzer.calculate_gait_parameters(
                right_events,
                foot_position.get('right')
            )
            results['right'] = {
                'events': right_events,
                'parameters': right_params
            }
        
        # 對稱性分析
        if 'left' in results and 'right' in results:
            left_cycle_durations = [c['duration'] for c in results['left']['events']['gait_cycles']]
            right_cycle_durations = [c['duration'] for c in results['right']['events']['gait_cycles']]
            
            symmetry = gait_analyzer.analyze_symmetry(left_cycle_durations, right_cycle_durations)
            results['symmetry'] = symmetry
        
        logger.info("Gait data processed successfully")
        return jsonify({
            'success': True,
            'results': results,
            'processing_time': pd.Timestamp.now().isoformat()
        })
        
    except Exception as e:
        logger.error(f"Error processing gait data: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

@app.route('/api/gait/export/<format_type>', methods=['POST'])
def export_gait_analysis(format_type):
    """導出步態分析結果"""
    try:
        data = request.get_json()
        
        if format_type == 'opensim':
            return export_opensim_format(data)
        elif format_type == 'csv':
            return export_csv_format(data)
        elif format_type == 'report':
            return export_report_format(data)
        else:
            return jsonify({'success': False, 'error': 'Unsupported format'}), 400
            
    except Exception as e:
        logger.error(f"Error exporting gait analysis: {str(e)}")
        return jsonify({'success': False, 'error': str(e)}), 500

def generate_mock_scone_data():
    """生成模擬SCONE數據"""
    time_points = np.linspace(0, 10, 1000)  # 10秒，100Hz
    
    # 模擬地面反力數據
    left_force = generate_gait_force_signal(time_points, phase_offset=0)
    right_force = generate_gait_force_signal(time_points, phase_offset=0.5)
    
    # 模擬足部位置
    left_position = generate_foot_trajectory(time_points, phase_offset=0)
    right_position = generate_foot_trajectory(time_points, phase_offset=0.5)
    
    return {
        'samplingRate': 100,
        'duration': 10,
        'timePoints': time_points.tolist(),
        'groundReactionForces': {
            'left': left_force.tolist(),
            'right': right_force.tolist()
        },
        'footPosition': {
            'left': left_position.tolist(),
            'right': right_position.tolist()
        },
        'metadata': {
            'simulation_type': 'SCONE',
            'model': 'human_walking',
            'environment': 'flat_ground'
        }
    }

def generate_mock_opengym_data():
    """生成模擬OpenGym數據"""
    time_points = np.linspace(0, 8, 800)  # 8秒，100Hz
    
    # 模擬步態數據，加入一些變異性
    left_force = generate_gait_force_signal(time_points, phase_offset=0, noise_level=0.1)
    right_force = generate_gait_force_signal(time_points, phase_offset=0.5, noise_level=0.1)
    
    return {
        'samplingRate': 100,
        'duration': 8,
        'timePoints': time_points.tolist(),
        'groundReactionForces': {
            'left': left_force.tolist(),
            'right': right_force.tolist()
        },
        'metadata': {
            'simulation_type': 'OpenGym',
            'environment': 'treadmill',
            'speed': 1.2  # m/s
        }
    }

def generate_mock_mocap_gait_data():
    """生成模擬MOCAP步態數據"""
    time_points = np.linspace(0, 12, 1200)  # 12秒，100Hz
    
    # 更真實的步態模式
    left_force = generate_realistic_gait_force(time_points, side='left')
    right_force = generate_realistic_gait_force(time_points, side='right')
    
    # 足部軌跡
    left_trajectory = generate_foot_trajectory(time_points, phase_offset=0)
    right_trajectory = generate_foot_trajectory(time_points, phase_offset=0.5)
    
    return {
        'samplingRate': 100,
        'duration': 12,
        'timePoints': time_points.tolist(),
        'groundReactionForces': {
            'left': left_force.tolist(),
            'right': right_force.tolist()
        },
        'footPosition': {
            'left': left_trajectory.tolist(),
            'right': right_trajectory.tolist()
        },
        'jointAngles': {
            'left_hip': generate_joint_angle(time_points, 'hip'),
            'left_knee': generate_joint_angle(time_points, 'knee'),
            'left_ankle': generate_joint_angle(time_points, 'ankle'),
            'right_hip': generate_joint_angle(time_points, 'hip', phase_offset=0.5),
            'right_knee': generate_joint_angle(time_points, 'knee', phase_offset=0.5),
            'right_ankle': generate_joint_angle(time_points, 'ankle', phase_offset=0.5)
        },
        'metadata': {
            'source': 'mocap',
            'subject_id': 'H0918',
            'trial': 'steady_walk',
            'markers_count': 26
        }
    }

def generate_gait_force_signal(time_points, phase_offset=0, noise_level=0.05):
    """生成步態地面反力信號"""
    gait_frequency = 0.8  # 步態頻率 0.8 Hz
    
    # 基本步態模式
    phase = 2 * np.pi * gait_frequency * time_points + phase_offset * 2 * np.pi
    
    # 創建典型的地面反力模式
    force = np.zeros_like(time_points)
    
    for i, p in enumerate(phase):
        cycle_phase = (p % (2 * np.pi)) / (2 * np.pi)
        
        if cycle_phase < 0.6:  # 支撐期 (60%)
            # 雙峰模式：heel strike peak, toe off peak
            if cycle_phase < 0.15:  # heel strike
                force[i] = 1.2 * np.sin(cycle_phase * np.pi / 0.15)
            elif cycle_phase < 0.45:  # mid stance
                force[i] = 0.8 + 0.2 * np.sin((cycle_phase - 0.15) * np.pi / 0.3)
            else:  # toe off
                force[i] = 1.0 + 0.3 * np.sin((cycle_phase - 0.45) * np.pi / 0.15)
        else:  # 擺動期 (40%)
            force[i] = 0
    
    # 添加噪聲
    noise = np.random.normal(0, noise_level, len(force))
    force = np.maximum(0, force + noise)  # 確保非負
    
    return force

def generate_realistic_gait_force(time_points, side='left'):
    """生成更真實的步態力量信號"""
    base_force = generate_gait_force_signal(time_points, 
                                          phase_offset=0 if side == 'left' else 0.5,
                                          noise_level=0.08)
    
    # 添加體重正規化 (假設70kg體重)
    body_weight = 70 * 9.81  # N
    return base_force * body_weight

def generate_foot_trajectory(time_points, phase_offset=0):
    """生成足部前後位置軌跡"""
    gait_frequency = 0.8
    phase = 2 * np.pi * gait_frequency * time_points + phase_offset * 2 * np.pi
    
    # 步幅約1.2m
    stride_length = 1.2
    trajectory = np.cumsum(stride_length * gait_frequency / 100 * np.ones_like(time_points))
    
    return trajectory

def generate_joint_angle(time_points, joint_type, phase_offset=0):
    """生成關節角度數據"""
    gait_frequency = 0.8
    phase = 2 * np.pi * gait_frequency * time_points + phase_offset * 2 * np.pi
    
    if joint_type == 'hip':
        # 髖關節角度範圍約 -10° 到 +30°
        angle = 10 + 20 * np.sin(phase)
    elif joint_type == 'knee':
        # 膝關節角度範圍約 0° 到 70°
        angle = 35 + 35 * np.sin(phase + np.pi/4)
    elif joint_type == 'ankle':
        # 踝關節角度範圍約 -20° 到 +15°
        angle = -5 + 15 * np.sin(phase + np.pi/2)
    
    return angle.tolist()

def load_mocap_gait_data(data_path):
    """載入實際MOCAP步態數據"""
    # 這裡實施實際的檔案讀取邏輯
    # 支援各種格式：.mat, .c3d, .csv, .sto等
    
    gait_files = []
    for ext in ['*.mat', '*.csv', '*.sto', '*.c3d']:
        gait_files.extend(Path(data_path).glob(ext))
    
    if not gait_files:
        raise FileNotFoundError(f"No gait data files found in {data_path}")
    
    # 處理找到的檔案
    combined_data = {}
    
    for file_path in gait_files:
        file_ext = file_path.suffix.lower()
        
        if file_ext == '.mat':
            data = sio.loadmat(str(file_path))
            combined_data.update(process_mat_gait_data(data))
        elif file_ext == '.csv':
            data = pd.read_csv(file_path)
            combined_data.update(process_csv_gait_data(data))
        elif file_ext == '.sto':
            data = load_opensim_sto_file(file_path)
            combined_data.update(process_sto_gait_data(data))
    
    return combined_data

def process_mat_gait_data(mat_data):
    """處理MATLAB格式的步態數據"""
    processed = {
        'samplingRate': 100,
        'groundReactionForces': {},
        'footPosition': {},
        'metadata': {'source': 'matlab_file'}
    }
    
    # 查找常見的變數名
    for key in mat_data.keys():
        if 'force' in key.lower() or 'grf' in key.lower():
            if 'left' in key.lower() or 'l' in key.lower():
                processed['groundReactionForces']['left'] = mat_data[key].flatten().tolist()
            elif 'right' in key.lower() or 'r' in key.lower():
                processed['groundReactionForces']['right'] = mat_data[key].flatten().tolist()
    
    return processed

def process_csv_gait_data(csv_data):
    """處理CSV格式的步態數據"""
    processed = {
        'samplingRate': 100,
        'groundReactionForces': {},
        'metadata': {'source': 'csv_file'}
    }
    
    # 假設CSV有time, left_force, right_force欄位
    if 'left_force' in csv_data.columns:
        processed['groundReactionForces']['left'] = csv_data['left_force'].tolist()
    if 'right_force' in csv_data.columns:
        processed['groundReactionForces']['right'] = csv_data['right_force'].tolist()
    
    return processed

def process_sto_gait_data(sto_data):
    """處理OpenSim STO格式的步態數據"""
    # STO檔案處理邏輯
    return {'samplingRate': 100, 'metadata': {'source': 'sto_file'}}

def load_opensim_sto_file(file_path):
    """載入OpenSim STO檔案"""
    # 實施STO檔案讀取邏輯
    return {}

def export_opensim_format(data):
    """導出OpenSim格式"""
    # 生成OpenSim相容的檔案
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.sto')
    
    # 寫入STO格式數據
    with open(temp_file.name, 'w') as f:
        f.write("Gait Analysis Results\n")
        f.write("version=1\n")
        f.write("nRows={}\n".format(len(data.get('timePoints', []))))
        f.write("nColumns=3\n")
        f.write("inDegrees=no\n")
        f.write("endheader\n")
        f.write("time\tleft_force\tright_force\n")
        
        time_points = data.get('timePoints', [])
        left_force = data.get('groundReactionForces', {}).get('left', [])
        right_force = data.get('groundReactionForces', {}).get('right', [])
        
        for i in range(len(time_points)):
            f.write(f"{time_points[i]:.6f}\t{left_force[i]:.6f}\t{right_force[i]:.6f}\n")
    
    return send_file(temp_file.name, as_attachment=True, download_name='gait_analysis.sto')

def export_csv_format(data):
    """導出CSV格式"""
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.csv')
    
    df = pd.DataFrame({
        'time': data.get('timePoints', []),
        'left_force': data.get('groundReactionForces', {}).get('left', []),
        'right_force': data.get('groundReactionForces', {}).get('right', [])
    })
    
    df.to_csv(temp_file.name, index=False)
    return send_file(temp_file.name, as_attachment=True, download_name='gait_analysis.csv')

def export_report_format(data):
    """導出分析報告"""
    temp_file = tempfile.NamedTemporaryFile(delete=False, suffix='.json')
    
    report = {
        'analysis_summary': {
            'duration': data.get('duration', 0),
            'sampling_rate': data.get('samplingRate', 100),
            'data_source': data.get('metadata', {}).get('source', 'unknown')
        },
        'gait_parameters': data.get('parameters', {}),
        'gait_events': data.get('events', {}),
        'generated_at': pd.Timestamp.now().isoformat()
    }
    
    with open(temp_file.name, 'w') as f:
        json.dump(report, f, indent=2)
    
    return send_file(temp_file.name, as_attachment=True, download_name='gait_analysis_report.json')

if __name__ == '__main__':
    # 確保必要的目錄存在
    os.makedirs('simulation/mocap_EMG_EEG_data/data_1009/path1_01/preprocessing/gait_slicing', exist_ok=True)
    os.makedirs('simulation/scone_output', exist_ok=True)
    
    logger.info("Starting Gait Analysis API server...")
    app.run(debug=True, host='0.0.0.0', port=5001)