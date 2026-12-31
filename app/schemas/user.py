
from datetime import datetime

from pydantic import (
    BaseModel,
    EmailStr,
    ConfigDict,
    Field
)


# ==========================================
# USER REGISTRATION
# ==========================================

class UserCreate(BaseModel):

    full_name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )

    email: EmailStr

    password: str = Field(
        ...,
        min_length=8,
        max_length=128
    )


# ==========================================
# USER RESPONSE
# ==========================================

class UserResponse(BaseModel):

    id: int
    full_name: str
    email: EmailStr
    is_active: bool
    created_at: datetime

    model_config = ConfigDict(from_attributes=True)


# ==========================================
# UPDATE USER PROFILE
# ==========================================

class UserProfileUpdate(BaseModel):

    full_name: str = Field(
        ...,
        min_length=2,
        max_length=100
    )


# ==========================================
# CHANGE PASSWORD
# ==========================================

class PasswordChange(BaseModel):

    current_password: str = Field(
        ...,
        min_length=8,
        max_length=128
    )

    new_password: str = Field(
        ...,
        min_length=8,
        max_length=128
    )
