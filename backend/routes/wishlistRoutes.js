const router=require("express").Router();

const {getWishlist,addTOWishlist,removeWishlistItem}=require("../controllers/wishlistController")
const authMiddleware=require("../middlewares/authMiddleware");

router.get("/",authMiddleware,getWishlist);
router.post("/add",authMiddleware,addTOWishlist);
router.delete("/:productId/:variantSku",authMiddleware,removeWishlistItem);

module.exports=router