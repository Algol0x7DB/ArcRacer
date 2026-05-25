// SPDX-License-Identifier: MIT
pragma solidity ^0.8.24;

contract ArcRacer {
    struct Racer {
        address addr;
        string name;
        uint256 points;
        uint256 laps;
        uint256 joinedAt;
    }

    struct Race {
        string name;
        uint256 pointReward;
        uint256 completions;
        bool active;
        uint256 createdAt;
    }

    Race[] public races;
    address[] public racerList;
    mapping(address => Racer) public racers;
    mapping(address => bool) public registered;
    mapping(uint256 => mapping(address => bool)) public hasRaced;
    address public owner;

    constructor() { owner = msg.sender; }

    function register(string calldata name) external {
        require(!registered[msg.sender], "Already registered");
        registered[msg.sender] = true;
        racers[msg.sender] = Racer(msg.sender, name, 0, 0, block.timestamp);
        racerList.push(msg.sender);
    }

    function createRace(string calldata name, uint256 pointReward) external {
        require(msg.sender == owner, "Not owner");
        races.push(Race(name, pointReward, 0, true, block.timestamp));
    }

    function submitLap(uint256 raceId) external {
        require(registered[msg.sender], "Not registered");
        require(races[raceId].active, "Race inactive");
        require(!hasRaced[raceId][msg.sender], "Already raced");
        hasRaced[raceId][msg.sender] = true;
        racers[msg.sender].points += races[raceId].pointReward;
        racers[msg.sender].laps++;
        races[raceId].completions++;
    }

    function getLeaderboard(uint256 count) external view returns (Racer[] memory) {
        uint256 n = count > racerList.length ? racerList.length : count;
        Racer[] memory result = new Racer[](n);
        for (uint256 i = 0; i < n; i++) result[i] = racers[racerList[i]];
        return result;
    }

    function getRace(uint256 id) external view returns (Race memory) { return races[id]; }
    function totalRacers() external view returns (uint256) { return racerList.length; }
    function totalRaces() external view returns (uint256) { return races.length; }
}
