const express= require("express");
const router=express.Router();

const {adminGetFormat,adminAddFormat,adminEditFormat,adminDeleteFormat,adminRestoreFormat}=require("../controllers/adminFormatController");
const adminAuth=require("../middlewares/adminAuth");
const uploadFormatIcon=require("../middlewares/adminFormatUpload")

router.get("/",adminAuth,adminGetFormat);
router.post("/",adminAuth,uploadFormatIcon.single("icon"),adminAddFormat);
router.put("/:id",adminAuth,uploadFormatIcon.single("icon"),adminEditFormat);
router.delete("/:id",adminAuth,adminDeleteFormat);
router.patch("/:id/restore",adminAuth,adminRestoreFormat)

module.exports=router;