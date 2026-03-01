from pydantic import BaseModel
from typing import Optional, Any, Union

class Response(BaseModel):
	status: bool
	error: Optional[Any] = None
	msg: Optional[Union[str, dict, list]] = None


class ResponseError(Exception):
	def __init__(self, status: bool, error: Optional[Any] = None, msg: Optional[Union[str, dict, list]] = None):
		self.status = status
		self.error = error
		self.msg = msg
		super().__init__(str(msg))
