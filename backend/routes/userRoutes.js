const express=require("express");
const router=express.Router();

const authMiddleware=require("../middlewares/authMiddleware");
const {getProfile, updateProfile, emailChange, verifyEmailChange,changepassword, deleteProfileImage, updateProfileImage}=require("../controllers/userController");
const uploadProfileImage = require("../middlewares/profileUpload");

router.get("/me",authMiddleware,getProfile);
router.patch("/me",authMiddleware,updateProfile)
router.post("/me/email",authMiddleware,emailChange)
router.patch("/me/email/verify",authMiddleware,verifyEmailChange)
router.patch("/me/password",authMiddleware,changepassword);
router.patch("/me/profile-image",authMiddleware,uploadProfileImage.single("profileImage"),updateProfileImage);
router.delete("/me/profile-image",authMiddleware,deleteProfileImage)

module.exports=router;