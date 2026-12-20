const express=require("express");

const router=express.Router();

const {getProducts,getProductDetails,getRating,getUserRating,updateRating,getRelatedProducts,getReviewRating}=require("../controllers/productController");
const authMiddleware = require("../middlewares/authMiddleware");

router.get("/",getProducts);
router.get("/:id",getProductDetails);
router.get("/:id/rating",getRating);
router.get("/:id/my-rating",authMiddleware,getUserRating);
router.put("/:id/rating",authMiddleware,updateRating);
router.get("/:id/related",getRelatedProducts)
router.get("/:id/reviews",getReviewRating);

module.exports=router;