from pydantic import BaseModel


# Login Request Schema
class UserLogin(BaseModel):

    email: str
    password: str


# JWT Token Response Schema
class Token(BaseModel):

    access_token: str
    token_type: str


# Token Payload Schema
class TokenData(BaseModel):

    email: str | None = None