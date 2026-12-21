package com.rehearsals.friends.api;

import java.util.List;

public record FriendRequestsResponse(List<FriendResponse> incoming, List<FriendResponse> outgoing) {
}
