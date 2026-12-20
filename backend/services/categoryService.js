const category= require("../models/category");
const products=require("../models/products")

async function addCategory({name,images,isListed}){
    return await category.create({name,images,isListed,isDeleted:!isListed});
}

async function getCategories({search,page,limit,isListed}){
    const filter={};

        if(isListed === "listed"){
        filter.isListed = true;
    } else if(isListed === "unlisted"){
        filter.isListed = false;
    }

    if(search){
        filter.name={
            $regex:search,
            $options:"i"
        };
    }

    const[categories, totalCategories]= await Promise.all([
        category.aggregate([
            {$match:filter},
            {$sort:{createdAt:-1}},
            {$skip:(page-1)*limit},
            {$limit:limit},
            {
                $lookup:{
                    from:products.collection.name,
                    localField:"_id",
                    foreignField:"categoryId",
                    as:"categories"
                }
            },
            {$addFields:{categoryCount:{$size:"$categories"}}},
            {$project:{categories:0}}
        ]),
        category.countDocuments(filter)
    ]);

    return {categories,totalCategories}
}

async function categoryNameExists(name,excludeId=null){
    const filter={name:name.trim()};

    if(excludeId){
        filter._id={$ne:excludeId}
    }

    const existingCategory= await category.findOne(filter).collation({locale:"en",strength:2});

    return Boolean(existingCategory);
}

async function updateCategory(id,updates){
    const existingCategory= await category.findById(id).select("images")

    if(!existingCategory){
        return null;
    }

    const previousImage=existingCategory.images

    const updatedCategory= await category.findByIdAndUpdate(id,{$set:updates},{returnDocument: "after",runValidators:true})

    if(!updatedCategory){
        return null;
    }

    return{updatedCategory,previousImage}
}

async function softDeleteCategory(id){
    return await category.findOneAndUpdate(
        {_id:id,isListed:true,isDeleted:false},
        {$set:{isListed:false,isDeleted:true}},
        {returnDocument:"after",runValidators:true});
}

async function adminRestoreCategory(id){
    return await category.findOneAndUpdate(
        {_id:id,isListed:false,isDeleted:true},
        {$set:{isDeleted:false,isListed:true}},
        {returnDocument:"after",runValidators:true}
    )
}

module.exports={addCategory,getCategories,updateCategory,softDeleteCategory,categoryNameExists,adminRestoreCategory}