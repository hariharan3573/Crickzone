const express= require("express");
const router=express.Router();

const {adminGetBrand,adminAddBrand,adminEditBrand,adminDeleteBrand,adminRestoreBrand}=require("../controllers/adminBrandController")
const adminAuth= require("../middlewares/adminAuth");
const uploadBrandLogo=require("../middlewares/adminBrandUpload")

router.get("/",adminGetBrand);
router.post("/",adminAuth,uploadBrandLogo.single("logo"),adminAddBrand);
router.put("/:id",adminAuth,uploadBrandLogo.single("logo"),adminEditBrand);
router.delete("/:id",adminAuth,adminDeleteBrand);
router.patch("/:id/restore", adminAuth, adminRestoreBrand);

module.exports=router;