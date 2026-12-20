const Wishlist= require("../models/wishlist");
const product=require("../models/products");
const {getProductDiscountPercentage}=require("./discountService")

async function getWishlist(userId){
    const wishlist=await Wishlist.findOne({userId})
    .populate({
        path:"items.productId",
        select:"name images isListed variants brandId",
        populate:{
            path:"brandId",
            select:"name"
        }
    })

    if(!wishlist){
        return null;
    }

    const discountPercentage=await getProductDiscountPercentage();

    const items=wishlist.items.map((item)=>{
        const selectedProduct=item.productId;

        if(!selectedProduct){
            return {productId:null,variantSku:item.variantSku}
        }

        const selectedVariant=selectedProduct.variants.find(variant=>
            variant.variantSku===item.variantSku
        )

        if(!selectedVariant){
            return {
                productId:{
                    id:selectedProduct._id,
                    name:selectedProduct.name,
                    images:selectedProduct.images,
                    brandId:selectedProduct.brandId,
                    isListed:selectedProduct.isListed
                },
                variantSku:item.variantSku
            }
        }

        const originalPrice=selectedVariant.price

        const discountedPrice=originalPrice-(originalPrice*discountPercentage/100);

        return {
            productId:{
                _id:selectedProduct._id,
                name:selectedProduct.name,
                images:selectedProduct.images,
                brandId:selectedProduct.brandId,
                isListed:selectedProduct.isListed
            },
            variantDetails:{
                weight:selectedVariant.weight,
                size:selectedVariant.size,
                grade:selectedVariant.grade,
                color:selectedVariant.color,
                type:selectedVariant.type,
                stock:selectedVariant.stock
            },
            originalPrice,
            discountedPrice,
            discountPercentage,
            variantSku:item.variantSku
        }
    })

    return {items}
}

async function addToWishlist(productId,variantSku,userId){
    const selectedProduct= await product.findById(productId);

    if(!selectedProduct){
        return null
    }

    if(!selectedProduct.isListed){
        return null
    }

    const selectedvariant=selectedProduct.variants.find(
        v=>v.variantSku===variantSku
    );

    if(!selectedvariant){
        return null
    }

    let wishlist= await Wishlist.findOne({userId});

    if(!wishlist){
        wishlist= new Wishlist({
            userId,
            items:[{
                productId,
                variantSku
            }]
        })

        await wishlist.save();

        return {productId,variantSku}
    }

    const existingItem=wishlist.items.find(
        item=> String(item.productId)===String(productId)&&
        item.variantSku===variantSku
    )

    if(existingItem){
        return null
    }

    wishlist.items.push({productId,variantSku})

    await wishlist.save();

    return {productId,variantSku}
}

async function removeWishlistItem(userId,productId,variantSku){
    const wishlist=await Wishlist.findOne({userId})

    if(!wishlist){
        return null
    }

    const existingItem=wishlist.items.find(
        item=>String(item.productId)===String(productId)&&
        item.variantSku===variantSku
    )

    if(!existingItem){
        return null
    }

    await Wishlist.updateOne(
        {userId},
        {
            $pull:{
                items:{
                    productId,
                    variantSku
                }
            }
        }
    );

    return true
}

module.exports={getWishlist,addToWishlist,removeWishlistItem}