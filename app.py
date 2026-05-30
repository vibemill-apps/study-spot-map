import os
from flask import Flask, render_template, request, jsonify, redirect, url_for
from flask_sqlalchemy import SQLAlchemy
from datetime import datetime

app = Flask(__name__)
app.config['SQLALCHEMY_DATABASE_URI'] = 'sqlite:///study_spots.db'
app.config['SQLALCHEMY_TRACK_MODIFICATIONS'] = False
db = SQLAlchemy(app)

class StudySpot(db.Model):
    id = db.Column(db.Integer, primary_key=True)
    name = db.Column(db.String(100), nullable=False)
    lat = db.Column(db.Float, nullable=False)
    lng = db.Column(db.Float, nullable=False)
    category = db.Column(db.String(50), nullable=False)  # library, cafe, study_room, other
    noise_level = db.Column(db.Integer, nullable=False)  # 1-5
    availability = db.Column(db.Integer, nullable=False)  # 0-100%
    wifi_quality = db.Column(db.Integer, nullable=False)  # 1-5
    vibe = db.Column(db.String(200), default='')
    voice_note = db.Column(db.String(500), default='')
    created_at = db.Column(db.DateTime, default=datetime.utcnow)

with app.app_context():
    db.create_all()
    # Seed data if empty
    if StudySpot.query.count() == 0:
        seed_data = [
            {'name': 'Main Library', 'lat': 40.7128, 'lng': -74.0060, 'category': 'library', 'noise_level': 2, 'availability': 60, 'wifi_quality': 4, 'vibe': 'Quiet, lots of desks', 'voice_note': 'Library is chill today.'},
            {'name': 'Campus Cafe', 'lat': 40.7135, 'lng': -74.0055, 'category': 'cafe', 'noise_level': 4, 'availability': 30, 'wifi_quality': 3, 'vibe': 'Buzzy, good coffee', 'voice_note': 'Coffee is great, but crowded.'},
            {'name': 'Engineering Building', 'lat': 40.7120, 'lng': -74.0070, 'category': 'study_room', 'noise_level': 1, 'availability': 80, 'wifi_quality': 5, 'vibe': 'Super quiet, perfect for focus', 'voice_note': 'Empty rooms on 3rd floor.'},
            {'name': 'Student Union', 'lat': 40.7130, 'lng': -74.0040, 'category': 'other', 'noise_level': 3, 'availability': 50, 'wifi_quality': 2, 'vibe': 'Busy but has couches', 'voice_note': 'WiFi is slow here.'},
        ]
        for data in seed_data:
            spot = StudySpot(**data)
            db.session.add(spot)
        db.session.commit()

@app.route('/')
def index():
    return render_template('index.html')

@app.route('/api/points')
def get_points():
    category = request.args.get('category')
    search = request.args.get('search')
    query = StudySpot.query
    if category and category != 'all':
        query = query.filter_by(category=category)
    if search:
        query = query.filter(StudySpot.name.contains(search))
    spots = query.all()
    return jsonify([{
        'id': s.id,
        'name': s.name,
        'lat': s.lat,
        'lng': s.lng,
        'category': s.category,
        'noise_level': s.noise_level,
        'availability': s.availability,
        'wifi_quality': s.wifi_quality,
        'vibe': s.vibe,
        'voice_note': s.voice_note
    } for s in spots])

@app.route('/api/points', methods=['POST'])
def add_point():
    data = request.get_json()
    if not data or not data.get('name') or not data.get('lat') or not data.get('lng'):
        return jsonify({'error': 'Missing required fields'}), 400
    spot = StudySpot(
        name=data['name'],
        lat=data['lat'],
        lng=data['lng'],
        category=data.get('category', 'other'),
        noise_level=int(data.get('noise_level', 3)),
        availability=int(data.get('availability', 50)),
        wifi_quality=int(data.get('wifi_quality', 3)),
        vibe=data.get('vibe', ''),
        voice_note=data.get('voice_note', '')
    )
    db.session.add(spot)
    db.session.commit()
    return jsonify({'id': spot.id}), 201

if __name__ == '__main__':
    app.run(debug=True)
# recheck this
# fix later
