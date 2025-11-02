<?php

// MySQL connection parameters
$host = 'localhost';
$username = 'dbuser';
$password = 'dbpassword';
$database = 'VooriMedDB';

// Create connection
$connection = new mysqli($host, $username, $password, $database);

// Check connection
if ($connection->connect_error) {
    die("Connection failed: " . $connection->connect_error);
}

// echo "Connected successfully to MySQL database!<br><br>";


// Close connection
// $connection->close();

/*
CREATE TABLE login_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    referer TEXT,
    login_status SMALLINT,
    username varchar(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
*/

/*
CREATE TABLE login_logs (
    id BIGINT AUTO_INCREMENT PRIMARY KEY,
    ip_address VARCHAR(45) NOT NULL,
    user_agent TEXT,
    referer TEXT,
    login_status SMALLINT,
    username varchar(150),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);
*/

?>
