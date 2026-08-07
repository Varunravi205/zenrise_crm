from ..core.crud import make_crud_router
from ..schemas.vendors import Vendor, VendorCreate, VendorUpdate

router = make_crud_router(
    table="vendors",
    read_model=Vendor,
    create_model=VendorCreate,
    update_model=VendorUpdate,
    search_fields=["name", "category", "contact_name"],
    filter_fields=["category"],
)
