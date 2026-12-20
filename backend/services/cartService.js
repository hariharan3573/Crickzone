
const Cart = require("../models/cart");
const product= require("../models/products");
const {getProductDiscountPercentage}=require("./discountService")

async function getCart(userId){

    const cart=await Cart.findOne({userId})
    .populate({
        path:"items.productId",
        select:"name images isListed variants brandId",
        populate:{
            path:"brandId",
            select:"name"
        }
    })

    if(!cart){
        return null
    }

    const discountPercentage=await getProductDiscountPercentage()

    let subTotal=0;
    let items=[];

    for(let item of cart.items){
        let products=item.productId;

        if(!products){
            items.push({
                productId:null,
                variantSku:item.variantSku,
                quantity:item.quantity,
                isAvailable:false
            });
        }else{
            const variant=products.variants.find(
                v=>v.variantSku===item.variantSku
            );

            const brandName=products.brandId ? products.brandId.name : "";

            const variantDetails=variant ? {
                weight: variant.weight,
                size:variant.size,
                grade:variant.grade,
                color:variant.color,
                type:variant.type
            }:{};

            if(!products.isListed){
                items.push({
                    productId:products._id,
                    productName:products.name,
                    brandName,
                    images:products.images,
                    variantSku:item.variantSku,
                    quantity:item.quantity,
                    ...variantDetails,
                    isAvailable:false
                })
            }else if(!variant || variant.stock < item.quantity){
                items.push({
                    productId:products._id,
                    productName:products.name,
                    brandName,
                    images:products.images,
                    variantSku:item.variantSku,
                    quantity:item.quantity,
                    ...variantDetails,
                    isAvailable:false
                })
            }else{

                const originalPrice=variant.price;

                const discountedPrice=Math.round(originalPrice-(originalPrice*discountPercentage/100))
                subTotal+=discountedPrice * item.quantity;

                items.push({
                    productId:products._id,
                    productName:products.name,
                    brandName,
                    images:products.images,
                    variantSku:item.variantSku,
                    quantity:item.quantity,
                    ...variantDetails,
                    originalPrice,
                    discountedPrice,
                    discountPercentage,
                    stock:variant.stock,
                    isAvailable:true
                })
            }
        }
    }

    const shipping=100;
    const total=subTotal + shipping

    return {items,subTotal,shipping,total}
}

async function addToCart(productId,variantSku,quantity,userId){
    const selectedProduct= await product.findById(productId);

    if(!selectedProduct){
        return null
    }

    if(!selectedProduct.isListed){
        return null
    }

    const selectedVariant = selectedProduct.variants.find(
        v=>v.variantSku === variantSku
    );

    if(!selectedVariant){
        return null
    }

    if(selectedVariant.stock < quantity){
        return null
    }

    let cart = await Cart.findOne({userId});

    if(!cart){
        await Cart.updateOne(
            {userId},
            {
                $push:{
                    items:{
                        productId,
                        variantSku,
                        quantity
                    }
                }
            },
            {
                upsert:true,
                runValidators:true
            }
        );
        return {
            productId,
            variantSku,
            quantity
        }
    }

    const existingItems=cart.items.find((items)=>{
        return (String(items.productId)===String(productId) && items.variantSku===variantSku)
    })

    if(existingItems){
        const newQuantity=existingItems.quantity+quantity

    if(newQuantity > selectedVariant.stock){
        return null
    }

    existingItems.quantity= newQuantity;

    await cart.save()
}else{
    await Cart.updateOne(
        {userId},
        {
            $push:{
            items:{
                productId,
                variantSku,
                quantity
            }
        }
    },
    {runValidators:true}
    )
}

return {
    productId,
    variantSku,
    quantity:existingItems ? existingItems.quantity : quantity 
}


}

async function updateCartQuantity(userId,productId,variantSku,quantity){
    const cart=await Cart.findOne({userId});

    if(!cart){
        return null
    }

    const selectedProduct=await product.findById(productId);

    if(!selectedProduct){
        return null
    }

    if(!selectedProduct.isListed){
        return null
    }

    const selectedVariant=selectedProduct.variants.find((v)=>{
        return v.variantSku===variantSku
    })

    if(!selectedVariant){
        return null
    }

    if(quantity > selectedVariant.stock){
        return null
    }

    const existingItem=cart.items.find((item)=>{
        return (
            String(item.productId)===String(productId)&&
            item.variantSku===variantSku
        )
    })

    if(!existingItem){
        return null
    }

    existingItem.quantity=quantity;

    await cart.save();

    return {
        productId,
        variantSku,
        quantity:existingItem.quantity
    }
}

async function removeCartItem(userId,productId,variantSku){
    const cart =await Cart.findOne({userId});

    if(!cart){
        return null
    }

    const exsitingItems=cart.items.find((item)=>{
        return (
            String(item.productId)===String(productId)&&
            item.variantSku===variantSku
        )
    })

    if(!exsitingItems){
        return null
    }

    await Cart.updateOne(
        {userId},
        {
            $pull:{
                items:{
                    productId,
                    variantSku
                }
            }
        }
    )

    return true


}

module.exports={getCart,addToCart,updateCartQuantity,removeCartItem}