USE emergency_system;

INSERT INTO users (name, email, password, role) VALUES
('Admin User', 'admin@college.edu', '$2a$10$examplehash', 'ADMIN'),
('Student User', 'student@college.edu', '$2a$10$examplehash', 'STUDENT'),
('Security User', 'security@college.edu', '$2a$10$examplehash', 'SECURITY');

INSERT INTO campus_nodes (name, building, floor, latitude, longitude, node_type) VALUES
('Block A', 'Block A', 1, 12.9719, 77.5937, 'BUILDING'),
('Block B', 'Block B', 2, 12.9725, 77.5945, 'BUILDING'),
('Library', 'Library', 1, 12.9731, 77.5940, 'BUILDING'),
('Main Gate', 'Main Gate', 0, 12.9708, 77.5928, 'EXIT'),
('Central Road', 'Campus', 0, 12.9722, 77.5938, 'ROAD');

INSERT INTO campus_edges (source_node, destination_node, distance, blocked, danger_level) VALUES
(1, 5, 120.0, FALSE, 'LOW'),
(5, 2, 140.0, FALSE, 'MEDIUM'),
(5, 3, 160.0, FALSE, 'LOW'),
(3, 4, 100.0, FALSE, 'LOW'),
(2, 4, 220.0, FALSE, 'MEDIUM');

INSERT INTO emergencies (type, description, severity, status, latitude, longitude, reported_by) VALUES
('FIRE', 'Smoke detected near Block B lab.', 'HIGH', 'ACTIVE', 12.9725, 77.5945, 2);
