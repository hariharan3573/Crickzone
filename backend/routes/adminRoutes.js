const express=require("express");
const router=express.Router();
const {adminLogin,adminLogout,getAdminProfile,changeAdminPassword, updateAdminProfileImage, deleteAdminProfileImage, getAllCustomers,updateCustomerStatus,getCustomerDetails}=require("../controllers/adminController");
const adminAuth=require("../middlewares/adminAuth");
const uploadProfileImage = require("../middlewares/profileUpload");


router.post("/login",adminLogin);
router.post("/logout",adminAuth,adminLogout)
router.get("/profile",adminAuth,getAdminProfile);
router.patch("/profile/password",adminAuth,changeAdminPassword)
router.patch("/profile/image",adminAuth,uploadProfileImage.single("profileImage"),updateAdminProfileImage)
router.delete("/profile/image",adminAuth,deleteAdminProfileImage);
router.get("/customer",adminAuth,getAllCustomers);
router.patch("/customer/:customerId/status",adminAuth,updateCustomerStatus);
router.get("/customer/:customerId",adminAuth,getCustomerDetails);


module.exports=router;