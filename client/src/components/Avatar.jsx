import React from 'react';

import './Avatar.css';

import imgAvatar from '../assets/images/avatars/2.png';


export default function Avatar(props) {
    return (
        <div className='avatarDiv'>
            <img className='avatarImage' src={props.avatar || imgAvatar} alt='profile avatar'></img>
        </div>
    )
}