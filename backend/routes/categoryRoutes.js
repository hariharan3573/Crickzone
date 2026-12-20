const express= require("express");
const router=express.Router();

const {addCategory,getCategories,updateCategory,softDeleteCategory,adminRestoreCategory}=require("../controllers/categoryController")
const adminAuth= require("../middlewares/adminAuth");
const categoryUpload=require("../middlewares/categoryUpload");

router.post("/",adminAuth,categoryUpload.single("images"),addCategory);
router.get("/",adminAuth,getCategories);
router.put("/:id",adminAuth,categoryUpload.single("images"),updateCategory)
router.delete("/:id",adminAuth,softDeleteCategory)
router.patch("/:id/restore",adminAuth,adminRestoreCategory)

module.exports=router;