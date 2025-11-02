<?php
session_start();
require_once 'mysql.php';

if(!isset($_SESSION['login'])){
    header('Location: msg.php?msg=You are not logged in&type=error&goto=login.php');
    exit();
}

if(!isset($_POST['submit'])){
    header('Location: panel.php');
    exit();
}

$user_id = $_SESSION['user_id'];
$name = trim($_POST['name'] ?? '');
$bio = trim($_POST['bio'] ?? '');
$password = $_POST['password'] ?? '';
$profile_picture = $_POST['current_profile_picture'] ?? 'default.png';

if(strlen($bio) > 500){
    $bio = substr($bio, 0, 500);
}

if(isset($_FILES['profile_picture']) && $_FILES['profile_picture']['error'] !== UPLOAD_ERR_NO_FILE){
    if($_FILES['profile_picture']['error'] !== UPLOAD_ERR_OK){
        header('Location: msg.php?msg=Failed to upload profile picture&type=error&goto=panel.php');
        exit();
    }

    $allowed_extensions = ['jpg','jpeg','png','gif'];
    $original_name = $_FILES['profile_picture']['name'];
    $extension = strtolower(pathinfo($original_name, PATHINFO_EXTENSION));

    if(!in_array($extension, $allowed_extensions, true)){
        header('Location: msg.php?msg=Unsupported image format&type=error&goto=panel.php');
        exit();
    }

    $max_size = 300 * 1024; // 300 KB
    if($_FILES['profile_picture']['size'] > $max_size){
        header('Location: msg.php?msg=Profile picture exceeds 300KB limit&type=error&goto=panel.php');
        exit();
    }

    $upload_dir = '/var/www/static/user_profiles/';
    if(!is_dir($upload_dir)){
        header('Location: msg.php?msg=Unable to prepare upload directory&type=error&goto=panel.php');
        exit();
    }

    $new_filename = 'user_' . $user_id . '_' . time() . '.' . $extension;
    $destination = $upload_dir . $new_filename;

    if(!move_uploaded_file($_FILES['profile_picture']['tmp_name'], $destination)){
        header('Location: msg.php?msg=Failed to save uploaded file&type=error&goto=panel.php');
        exit();
    }

    $profile_picture = $new_filename;
}

if($password !== ''){
    $hashed_password = password_hash($password, PASSWORD_DEFAULT);
    $update_sql = "UPDATE users SET name = ?, bio = ?, password = ?, profile_picture = ?, updated_at = NOW() WHERE id = ?";
    $stmt = $connection->prepare($update_sql);
    $stmt->bind_param('ssssi', $name, $bio, $hashed_password, $profile_picture, $user_id);
} else {
    $update_sql = "UPDATE users SET name = ?, bio = ?, profile_picture = ?, updated_at = NOW() WHERE id = ?";
    $stmt = $connection->prepare($update_sql);
    $stmt->bind_param('sssi', $name, $bio, $profile_picture, $user_id);
}

$stmt->execute();

if($stmt->affected_rows < 0){
    header('Location: msg.php?msg=Failed to update profile&type=error&goto=panel.php');
    exit();
}

$_SESSION['name'] = $name;
$_SESSION['bio'] = $bio;
$_SESSION['profile_picture'] = $profile_picture;

header('Location: msg.php?msg=Profile updated successfully&type=success&goto=panel.php');
exit();

