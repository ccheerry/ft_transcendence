// SPDX-License-Identifier: GPL-3.0

pragma solidity >=0.8.2 <0.9.0;

/**
 * @title Scoreboard storage
 */
contract Scoreboard {

    address public creator;
    mapping(uint256 => uint256) public score;
    uint256[] public players;

    constructor ()
    {
        creator = msg.sender;
    }

    function getPlayerScore(uint256 player) public view returns (uint256)
    {
        return score[player];
    }

    function getPlayers() public view returns (uint256[] memory)
    {
        return players;
    }

    function addPlayerScore(uint256 player, uint256 player_score) public
    {
        require(msg.sender == creator, "Do not try to cheat!");
        if (score[player] < player_score)
        {
            score[player] = player_score;
            if (!playerExists(player))
            {
                players.push(player);
            }
        }
    }

    function deletePlayer(uint256 player) public
    {
        require(msg.sender == creator, "Do not try to cheat!");
        require(playerExists(player), "Player does not exists");
        uint256 playerIndex = getPlayerIndex(player);
        for (uint256 i = playerIndex; i < players.length; i++)
        {
            players[i-1] = players[i];
        }
        players.pop();
        score[player] = 0;
    }

    ///// UTILS /////
    
    function playerExists(uint256 player) public view returns (bool)
    {
        for (uint256 i = 0; i < players.length; i++)
        {
            if (players[i] == player)
                return true;
        }
        return false;
    }

    function getPlayerIndex(uint256 player) public view returns (uint256)
    {
        for (uint256 i = 0; i < players.length; i++) 
        {
            if (players[i] == player)
                return i+1;
        }
        return 0;
    }
}
